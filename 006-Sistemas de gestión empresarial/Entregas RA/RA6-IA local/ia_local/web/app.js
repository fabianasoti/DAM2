"use strict"
// Interfaz de la aplicación. Se comunica con el servidor de dos formas:
//  - peticiones HTTP (fetch) para las acciones: lanzar tareas, revisar preguntas, valorar...
//  - un WebSocket para lo que ocurre "en directo": progreso de las tareas y respuestas del chat

const $ = (selector) => document.querySelector(selector)

// Crea un elemento HTML. Se usa textContent (nunca innerHTML) para que ningún texto externo pueda inyectar código
function el(etiqueta, propiedades = {}, ...hijos) {
  const elemento = Object.assign(document.createElement(etiqueta), propiedades)
  elemento.append(...hijos)
  return elemento
}

const NOMBRES_TAREA = {
  scrap: "Descargando datos", qa: "Generando preguntas y respuestas", indexar: "Indexando el RAG",
  afinar: "Afinando el modelo", exportar: "Creando el paquete", importar: "Importando el paquete",
}
const DESCRIPCION_PERFIL = {
  rapido: "1 época, para comprobar que todo funciona.",
  equilibrado: "3 épocas, un buen punto de partida.",
  calidad: "5 épocas y más capacidad: tarda bastante más.",
}

const estado = { proyecto: null, sistema: null, resumen: null, filtro: "", pagina: 0, tareaActual: "libre" }
let ws = null
let metricas = []

// ---------- Comunicación con el servidor ----------

async function api(ruta, datos, metodo) {
  const opciones = { method: metodo || (datos === undefined ? "GET" : "POST") }
  if (datos !== undefined) {
    opciones.headers = { "Content-Type": "application/json" }
    opciones.body = JSON.stringify(datos)
  }
  const respuesta = await fetch(ruta, opciones)
  const cuerpo = await respuesta.json().catch(() => ({}))
  if (!respuesta.ok) throw new Error(cuerpo.error || "Error " + respuesta.status)
  return cuerpo
}

const rutaProyecto = (resto = "") => "/api/proyectos/" + encodeURIComponent(estado.proyecto) + resto

function avisar(texto, esError = false) {
  const caja = $("#aviso-flotante")
  caja.textContent = texto
  caja.className = esError ? "error" : ""
  clearTimeout(avisar.temporizador)
  avisar.temporizador = setTimeout(() => caja.classList.add("oculto"), esError ? 6000 : 3000)
}

// Ejecuta una acción y, si falla, enseña el motivo en un aviso
async function intentar(accion) {
  try {
    return await accion()
  } catch (error) {
    avisar(error.message, true)
  }
}

// ---------- Proyectos y estado general ----------

async function cargarProyectos(seleccionar) {
  const { proyectos } = await api("/api/proyectos")
  const selector = $("#proyecto")
  selector.replaceChildren(...proyectos.map((p) => el("option", { value: p, textContent: p })))
  estado.proyecto = proyectos.includes(seleccionar) ? seleccionar
    : proyectos.includes(localStorage.proyecto) ? localStorage.proyecto : proyectos[0] || null
  if (estado.proyecto) selector.value = estado.proyecto
  localStorage.proyecto = estado.proyecto || ""
  $("#sin-proyecto").classList.toggle("oculto", estado.proyecto !== null)
  await refrescarTodo()
}

async function refrescarSistema() {
  estado.sistema = await api("/api/sistema")
  const { ollama, gpu } = estado.sistema
  Object.assign($("#chip-ollama"), { textContent: ollama ? "Ollama conectado" : "Ollama apagado", className: "chip " + (ollama ? "bien" : "mal") })
  Object.assign($("#chip-gpu"), { textContent: gpu ? "GPU NVIDIA" : "Sin GPU NVIDIA", className: "chip " + (gpu ? "bien" : "mal") })
  $("#aviso-gpu").classList.toggle("oculto", gpu)
  rellenarSelectores()
}

async function refrescarTodo() {
  await intentar(async () => {
    await refrescarSistema()
    if (!estado.proyecto) return
    estado.resumen = await api(rutaProyecto())
    pintarResumen()
    await cargarQa()
  })
}

function rellenarSelector(selector, valores, preferido) {
  const anterior = selector.value
  selector.replaceChildren(...valores.map((v) => el("option", { value: v, textContent: v })))
  selector.value = valores.includes(anterior) ? anterior : (valores.includes(preferido) ? preferido : valores[0] || "")
}

function rellenarSelectores() {
  const { modelos, modelo_qa, afinado } = estado.sistema
  rellenarSelector($("#qa-modelo"), modelos, modelo_qa)
  rellenarSelector($("#af-modelo"), afinado.modelos, "Qwen/Qwen2.5-1.5B-Instruct")
  rellenarSelector($("#af-perfil"), afinado.perfiles, "equilibrado")
  rellenarSelector($("#af-cuantizacion"), afinado.cuantizaciones, "Q4_K_M")
  const afinadoActual = estado.resumen && estado.resumen.modelo_afinado
  const ordenados = [...modelos].sort((a, b) => (b.split(":")[0] === afinadoActual) - (a.split(":")[0] === afinadoActual))
  rellenarSelector($("#chat-modelo"), ordenados, ordenados[0])
  mostrarPerfil()
}

function mostrarPerfil() {
  $("#info-perfil").textContent = DESCRIPCION_PERFIL[$("#af-perfil").value] || ""
}

function pintarResumen() {
  const r = estado.resumen
  // Datos
  $("#num-documentos").textContent = "(" + r.documentos.length + ")"
  $("#lista-documentos").replaceChildren(...r.documentos.map((d) => el("li", {},
    el("span", { textContent: d.nombre + " · " + Math.round(d.bytes / 1024) + " KB" }),
    el("button", { className: "secundario", textContent: "Borrar", onclick: () => borrarDocumento(d.nombre) }))))
  $("#info-rag").textContent = r.fragmentos_rag + " fragmentos indexados"
  // Afinado
  $("#info-dataset").textContent = r.ejemplos + " ejemplos de entrenamiento (" + r.qa.pendiente + " pendientes + "
    + r.qa.aprobado + " aprobados). Valoraciones del chat: " + r.valoraciones.positivas + " 👍 / " + r.valoraciones.negativas + " 👎."
  if (!$("#af-nombre").value) $("#af-nombre").value = estado.proyecto + "-ft"
  // Paquete
  $("#info-modelo").textContent = r.modelo_afinado ? "Modelo afinado: " + r.modelo_afinado : "Todavía no hay ningún modelo afinado."
  $("#lista-paquetes").replaceChildren(...r.exportaciones.map((z) => el("li", {},
    el("span", { textContent: z.nombre + " · " + (z.bytes / 1024 ** 3).toFixed(2) + " GB" }),
    el("a", { href: rutaProyecto("/descargas/" + encodeURIComponent(z.nombre)), textContent: "Descargar" }))))
  rellenarSelectores()
}

// ---------- Pestañas ----------

document.querySelectorAll("#pestanas button").forEach((boton) => {
  boton.onclick = () => {
    document.querySelectorAll("#pestanas button").forEach((b) => b.classList.toggle("activa", b === boton))
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("oculto", p.id !== boton.dataset.pestana))
    if (boton.dataset.pestana === "afinado") dibujarGrafica()
  }
})

$("#proyecto").onchange = async () => {
  estado.proyecto = $("#proyecto").value
  localStorage.proyecto = estado.proyecto
  $("#af-nombre").value = ""
  nuevaConversacion()
  await refrescarTodo()
}

const dialogo = $("#dialogo-proyecto")
$("#nuevo-proyecto").onclick = () => dialogo.showModal()
dialogo.onclose = () => intentar(async () => {
  if (dialogo.returnValue !== "ok") return
  const nombre = $("#np-nombre").value.trim()
  await api("/api/proyectos", { nombre, tema: $("#np-tema").value.trim() })
  $("#np-nombre").value = $("#np-tema").value = ""
  await cargarProyectos(nombre)
})

// ---------- Tareas ----------

async function lanzar(tarea, parametros) {
  await intentar(() => api(rutaProyecto("/tareas/" + tarea), parametros))
}

const numero = (selector) => Number($(selector).value)

$("#scrap-modo").onchange = () => $("#fila-categoria").classList.toggle("oculto", $("#scrap-modo").value !== "categoria")
$("#btn-scrap").onclick = () => lanzar("scrap", {
  url: $("#scrap-url").value.trim(), modo: $("#scrap-modo").value,
  categoria: $("#scrap-categoria").value.trim(), maximo: numero("#scrap-max"),
})
$("#btn-indexar").onclick = () => lanzar("indexar", {})
$("#btn-qa").onclick = () => lanzar("qa", {
  modelo: $("#qa-modelo").value, preguntas_por_fragmento: numero("#qa-cantidad"), max_fragmentos: numero("#qa-max"),
})
$("#btn-afinar").onclick = () => lanzar("afinar", {
  modelo_hf: $("#af-modelo").value, perfil: $("#af-perfil").value,
  cuantizacion: $("#af-cuantizacion").value, nombre: $("#af-nombre").value.trim(),
})
$("#af-perfil").onchange = mostrarPerfil
$("#btn-exportar").onclick = () => lanzar("exportar", {})
$("#btn-importar").onclick = () => lanzar("importar", { ruta: $("#importar-ruta").value })
$("#dock-cancelar").onclick = () => intentar(() => api("/api/cancelar", {}))

function pintarTarea(tarea) {
  const dock = $("#dock")
  const enCurso = tarea.estado === "en_curso"
  dock.className = tarea.estado
  $("#dock-titulo").textContent = tarea.nombre
    ? NOMBRES_TAREA[tarea.nombre] + (tarea.estado === "en_curso" ? "" : " · " + tarea.estado.replace("_", " "))
    : "Sin tareas en curso"
  $("#dock-barra").value = tarea.progreso
  $("#dock-porcentaje").textContent = tarea.nombre ? Math.round(tarea.progreso) + " %" : ""
  $("#dock-mensaje").textContent = tarea.mensaje || ""
  $("#dock-cancelar").classList.toggle("oculto", !enCurso)
  document.querySelectorAll("[data-tarea]").forEach((boton) => { boton.disabled = enCurso })
  // Al terminar una tarea, se refrescan los datos de pantalla
  if (estado.tareaActual === "en_curso" && !enCurso) refrescarTodo()
  estado.tareaActual = tarea.estado
}

function anadirLog(lineas) {
  if (lineas.length === 0) return
  const registro = $("#registro")
  registro.append(lineas.join("\n") + "\n")
  const todas = registro.textContent.split("\n")
  if (todas.length > 600) registro.textContent = todas.slice(-500).join("\n")
  registro.scrollTop = registro.scrollHeight
}

// ---------- Datos: subir y borrar ----------

$("#btn-subir").onclick = () => intentar(async () => {
  const archivo = $("#subir-archivo").files[0]
  if (!archivo) throw new Error("Elige un archivo")
  const formulario = new FormData()
  formulario.append("archivo", archivo)
  const respuesta = await fetch(rutaProyecto("/subir"), { method: "POST", body: formulario })
  const cuerpo = await respuesta.json()
  if (!respuesta.ok) throw new Error(cuerpo.error)
  avisar(cuerpo.mensaje)
  $("#subir-archivo").value = ""
  await refrescarTodo()
})

async function borrarDocumento(nombre) {
  if (!confirm("¿Borrar " + nombre + "?")) return
  await intentar(async () => {
    await api(rutaProyecto("/documentos/" + encodeURIComponent(nombre)), undefined, "DELETE")
    await refrescarTodo()
  })
}

// ---------- Preguntas y respuestas ----------

const TAMANO_PAGINA = 10

async function cargarQa() {
  const consulta = new URLSearchParams({ estado: estado.filtro, texto: $("#qa-buscar").value.trim(), pagina: estado.pagina })
  const { total, filas } = await api(rutaProyecto("/qa?" + consulta))
  const paginas = Math.max(1, Math.ceil(total / TAMANO_PAGINA))
  $("#lista-qa").replaceChildren(...(filas.length ? filas.map(tarjetaQa) : [el("p", { className: "nota", textContent: "No hay preguntas todavía." })]))
  $("#qa-pagina").textContent = "Página " + (estado.pagina + 1) + " de " + paginas + " · " + total + " preguntas"
  $("#qa-anterior").disabled = estado.pagina === 0
  $("#qa-siguiente").disabled = estado.pagina + 1 >= paginas
}

function tarjetaQa(fila) {
  const cambiar = (cambios) => intentar(async () => {
    await api(rutaProyecto("/qa/" + fila.id), cambios)
    await refrescarTodo()
  })
  const tarjeta = el("div", { className: "qa " + fila.estado },
    el("div", { className: "pregunta", textContent: fila.pregunta }),
    el("div", { textContent: fila.respuesta }),
    el("div", { className: "meta", textContent: fila.estado + " · " + fila.origen + (fila.fuente ? " · " + fila.fuente : "") }),
    el("div", { className: "acciones" },
      el("button", { className: "secundario", textContent: "👍", title: "Aprobar", onclick: () => cambiar({ estado: "aprobado" }) }),
      el("button", { className: "secundario", textContent: "👎", title: "Descartar", onclick: () => cambiar({ estado: "descartado" }) }),
      el("button", { className: "secundario", textContent: "Editar", onclick: () => editarQa(tarjeta, fila, cambiar) })))
  return tarjeta
}

function editarQa(tarjeta, fila, cambiar) {
  const pregunta = el("textarea", { value: fila.pregunta })
  const respuesta = el("textarea", { value: fila.respuesta })
  tarjeta.replaceChildren(pregunta, respuesta, el("div", { className: "acciones" },
    el("button", { textContent: "Guardar", onclick: () => cambiar({ pregunta: pregunta.value, respuesta: respuesta.value, estado: "aprobado" }) }),
    el("button", { className: "secundario", textContent: "Cancelar", onclick: cargarQa })))
}

document.querySelectorAll("[data-filtro]").forEach((boton) => {
  boton.onclick = () => {
    document.querySelectorAll("[data-filtro]").forEach((b) => b.classList.toggle("activa", b === boton))
    estado.filtro = boton.dataset.filtro
    estado.pagina = 0
    intentar(cargarQa)
  }
})
$("#qa-buscar").oninput = () => { estado.pagina = 0; intentar(cargarQa) }
$("#qa-anterior").onclick = () => { estado.pagina--; intentar(cargarQa) }
$("#qa-siguiente").onclick = () => { estado.pagina++; intentar(cargarQa) }

// ---------- Gráfica del loss ----------

function dibujarGrafica() {
  const lienzo = $("#grafica")
  const g = lienzo.getContext("2d")
  const { width: ancho, height: alto } = lienzo
  const margen = 36
  g.clearRect(0, 0, ancho, alto)
  g.fillStyle = "#7a7090"
  g.font = "12px sans-serif"
  if (metricas.length < 2) {
    g.fillText("Aquí aparecerá la curva cuando empiece el entrenamiento", margen, alto / 2)
    return
  }
  const pasos = metricas.map((m) => m.paso), perdidas = metricas.map((m) => m.loss)
  const [maxPaso, maxLoss, minLoss] = [Math.max(...pasos), Math.max(...perdidas), Math.min(...perdidas)]
  const x = (paso) => margen + (paso / maxPaso) * (ancho - margen * 2)
  const y = (loss) => alto - margen - ((loss - minLoss) / ((maxLoss - minLoss) || 1)) * (alto - margen * 2)
  g.strokeStyle = "#6b4fa0"
  g.lineWidth = 2
  g.beginPath()
  metricas.forEach((m, i) => (i ? g.lineTo(x(m.paso), y(m.loss)) : g.moveTo(x(m.paso), y(m.loss))))
  g.stroke()
  g.fillText("loss " + maxLoss.toFixed(2), 4, margen)
  g.fillText(minLoss.toFixed(2), 4, alto - margen)
  g.fillText("paso " + maxPaso, ancho - margen - 40, alto - 10)
}

// ---------- Chat ----------

let contadorChat = 0
let respuestaActiva = null      // respuesta que se está recibiendo ahora mismo
let historial = []              // conversación actual, para dar contexto al modelo

function anadirBurbuja(tipo, texto) {
  const burbuja = el("div", { className: "burbuja " + tipo, textContent: texto })
  $("#mensajes").append(burbuja)
  $("#mensajes").scrollTop = $("#mensajes").scrollHeight
  return burbuja
}

function nuevaConversacion() {
  historial = []
  respuestaActiva = null
  $("#mensajes").replaceChildren()
  anadirBurbuja("sistema", "Escribe tu primera pregunta.")
}

$("#chat-nueva").onclick = nuevaConversacion

$("#formulario").onsubmit = (evento) => {
  evento.preventDefault()
  const pregunta = $("#texto").value.trim()
  if (!pregunta || respuestaActiva) return
  if (!estado.proyecto) return avisar("Crea o elige un proyecto primero", true)
  if (!$("#chat-modelo").value) return avisar("No hay modelos en Ollama", true)
  if (!ws || ws.readyState !== WebSocket.OPEN) return avisar("Sin conexión con el servidor", true)

  anadirBurbuja("yo", pregunta)
  const burbuja = anadirBurbuja("ia", "Pensando...")
  respuestaActiva = { id: ++contadorChat, burbuja, texto: "", pregunta, modelo: $("#chat-modelo").value, fuentes: [] }
  ws.send(JSON.stringify({
    tipo: "pregunta", id: respuestaActiva.id, proyecto: estado.proyecto, modelo: respuestaActiva.modelo,
    rag: $("#chat-rag").checked, pregunta, historial: historial.slice(),
  }))
  $("#texto").value = ""
}

function alRecibirChat(datos) {
  const activa = respuestaActiva
  if (!activa || datos.id !== activa.id) return
  if (datos.tipo === "chat_inicio") {
    activa.fuentes = datos.fuentes
  } else if (datos.tipo === "chat_token") {
    activa.texto += datos.texto
    activa.burbuja.textContent = activa.texto
  } else if (datos.tipo === "chat_error") {
    activa.burbuja.className = "burbuja sistema"
    activa.burbuja.textContent = datos.mensaje
    respuestaActiva = null
  } else if (datos.tipo === "chat_fin") {
    historial.push({ role: "user", content: activa.pregunta }, { role: "assistant", content: activa.texto })
    if (activa.fuentes.length) activa.burbuja.append(el("div", { className: "fuentes", textContent: "Fuentes: " + activa.fuentes.join(", ") }))
    activa.burbuja.append(controlesValoracion(activa))
    respuestaActiva = null
  }
  $("#mensajes").scrollTop = $("#mensajes").scrollHeight
}

function controlesValoracion(respuesta) {
  const caja = el("div", { className: "valorar" })
  const enviar = (valoracion, correccion = "") => intentar(async () => {
    await api(rutaProyecto("/valoraciones"), {
      pregunta: respuesta.pregunta, respuesta: respuesta.texto, valoracion, correccion,
      modelo: respuesta.modelo, fuentes: respuesta.fuentes,
    })
    caja.replaceChildren(el("span", { className: "nota", textContent: valoracion === 1 ? "👍 Guardada para el próximo afinado" : "👎 Gracias por el aviso" }))
    refrescarTodo()
  })
  const pulgarArriba = el("button", { textContent: "👍", title: "Buena respuesta", onclick: () => enviar(1) })
  const pulgarAbajo = el("button", { textContent: "👎", title: "Mala respuesta", onclick: () => {
    const correccion = el("textarea", { placeholder: "Si quieres, escribe la respuesta correcta (se usará para entrenar)" })
    caja.replaceChildren(correccion, el("button", { textContent: "Enviar", onclick: () => enviar(-1, correccion.value) }))
  } })
  caja.append(pulgarArriba, pulgarAbajo)
  return caja
}

// ---------- Conexión en directo ----------

function conectar() {
  ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/ws")
  ws.onmessage = (mensaje) => {
    const datos = JSON.parse(mensaje.data)
    if (datos.tipo === "instantanea") {
      $("#registro").textContent = ""
      anadirLog(datos.log)
      metricas = datos.metricas
      estado.tareaActual = datos.tarea.estado
      pintarTarea(datos.tarea)
      dibujarGrafica()
    } else if (datos.tipo === "tarea") {
      pintarTarea(datos.tarea)
    } else if (datos.tipo === "log") {
      anadirLog([datos.linea])
    } else if (datos.tipo === "metrica") {
      metricas.push(datos)
      dibujarGrafica()
    } else if (datos.tipo.startsWith("chat_")) {
      alRecibirChat(datos)
    }
  }
  ws.onclose = () => {
    if (respuestaActiva) alRecibirChat({ tipo: "chat_error", id: respuestaActiva.id, mensaje: "Se perdió la conexión con el servidor" })
    setTimeout(conectar, 3000)
  }
}

// ---------- Inicio ----------

$("#scrap-modo").onchange()
nuevaConversacion()
conectar()
intentar(() => cargarProyectos())
