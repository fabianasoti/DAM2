"use strict"
// Interfaz de la aplicación. Se comunica con el servidor de dos formas:
//  - peticiones HTTP (fetch) para las acciones: lanzar tareas, revisar preguntas, valorar...
//  - un WebSocket para lo que ocurre "en directo": progreso de las tareas y respuestas del chat

const $ = (selector) => document.querySelector(selector)

// Crea un elemento HTML. Se usa textContent (nunca innerHTML) para que ningún texto externo pueda inyectar código
function el(etiqueta, propiedades = {}, ...hijos) {
  const elemento = document.createElement(etiqueta)
  for (const [clave, valor] of Object.entries(propiedades)) {
    if (clave === "etiqueta") elemento.setAttribute("aria-label", valor)     // etiqueta accesible
    else elemento[clave] = valor
  }
  elemento.append(...hijos)
  return elemento
}

// ---------- Textos en lenguaje sencillo ----------

const NOMBRES_TAREA = {
  scrap: "Descargando datos", qa: "Creando preguntas y respuestas", indexar: "Preparando la consulta de documentos",
  afinar: "Entrenando la IA", exportar: "Creando el archivo .zip", importar: "Importando el archivo .zip",
}
const RESULTADO_TAREA = { terminada: "terminado", error: "con error", cancelada: "cancelado" }

const PERFILES = {
  rapido: ["Rápida", "Para comprobar que todo funciona (minutos)"],
  equilibrado: ["Equilibrada", "Recomendada (3 vueltas a los datos)"],
  calidad: ["Alta calidad", "Tarda bastante más (5 vueltas)"],
}
const MODELOS_BASE = {
  "Qwen/Qwen2.5-0.5B-Instruct": "Mini (0.5B) · muy rápido, respuestas sencillas",
  "Qwen/Qwen2.5-1.5B-Instruct": "Pequeño (1.5B) · recomendado",
  "Qwen/Qwen2.5-3B-Instruct": "Mediano (3B) · mejor, necesita más memoria de la tarjeta",
  "Qwen/Qwen2.5-7B-Instruct": "Grande (7B) · solo con tarjeta potente (12 GB o más)",
}
const TAMANOS = { Q4_K_M: "Ligero (Q4) · recomendado", Q5_K_M: "Equilibrado (Q5)", Q8_0: "Casi sin pérdida (Q8) · pesa más" }
const ESTADOS_QA = { pendiente: "sin revisar", aprobado: "aprobada", descartado: "descartada" }
const ORIGENES_QA = { generado: "creada por la IA", subido: "de tu archivo", chat: "del chat", correccion: "corregida por ti" }

const PASOS = ["datos", "qa", "afinado", "chat", "paquete"]
const estado = { proyecto: null, sistema: null, resumen: null, paso: "datos", filtro: "", pagina: 0, tareaActual: "libre" }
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
  avisar.temporizador = setTimeout(() => caja.classList.add("oculto"), esError ? 7000 : 3500)
}

// Ejecuta una acción y, si falla, enseña el motivo en un aviso
async function intentar(accion) {
  try {
    return await accion()
  } catch (error) {
    avisar(error.message, true)
  }
}

// Pregunta «¿seguro?» con un diálogo accesible (en lugar del confirm() del navegador)
function confirmar(texto) {
  const dialogo = $("#dialogo-confirmar")
  $("#confirmar-texto").textContent = texto
  dialogo.returnValue = ""
  dialogo.showModal()
  return new Promise((resolver) => { dialogo.onclose = () => resolver(dialogo.returnValue === "ok") })
}

// ---------- Pasos (pestañas) ----------

function irA(paso, moverFoco = false) {
  estado.paso = paso
  PASOS.forEach((id) => {
    const activo = id === paso
    const pestana = $("#tab-" + id)
    pestana.setAttribute("aria-selected", activo)
    pestana.tabIndex = activo ? 0 : -1
    $("#" + id).classList.toggle("oculto", !activo || estado.proyecto === null)
  })
  if (paso === "afinado") dibujarGrafica()
  if (moverFoco) { $("#" + paso).focus(); window.scrollTo(0, 0) }
}

$("#pasos").addEventListener("click", (evento) => {
  const pestana = evento.target.closest("[role=tab]")
  if (pestana) irA(pestana.id.slice(4))
})
// Con el teclado: flechas para moverse entre pasos
$("#pasos").addEventListener("keydown", (evento) => {
  const desplazamiento = { ArrowRight: 1, ArrowLeft: -1 }[evento.key]
  if (evento.key !== "Home" && evento.key !== "End" && desplazamiento === undefined) return
  const actual = PASOS.indexOf(estado.paso)
  const nuevo = evento.key === "Home" ? 0 : evento.key === "End" ? PASOS.length - 1
    : (actual + desplazamiento + PASOS.length) % PASOS.length
  irA(PASOS[nuevo])
  $("#tab-" + PASOS[nuevo]).focus()
  evento.preventDefault()
})
document.querySelectorAll("[data-ir]").forEach((boton) => { boton.onclick = () => irA(boton.dataset.ir, true) })

// Marca con ✓ los pasos que ya están hechos
function marcarPasosHechos() {
  const r = estado.resumen
  const hechos = {
    datos: r.documentos.length > 0, qa: r.qa.pendiente + r.qa.aprobado + r.qa.descartado > 0,
    afinado: Boolean(r.modelo_afinado), chat: r.valoraciones.positivas + r.valoraciones.negativas > 0,
    paquete: r.exportaciones.length > 0,
  }
  PASOS.forEach((id, i) => {
    const pestana = $("#tab-" + id)
    pestana.classList.toggle("hecho", hechos[id])
    pestana.querySelector("b").textContent = hechos[id] ? "✓" : String(i + 1)
    pestana.title = hechos[id] ? "Paso completado" : ""
  })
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
  // Sin proyectos solo se enseña la bienvenida
  const hayProyecto = estado.proyecto !== null
  $("#bienvenida").classList.toggle("oculto", hayProyecto)
  document.querySelector("nav").classList.toggle("oculto", !hayProyecto)
  irA(estado.paso)
  await refrescarTodo()
}

async function refrescarSistema() {
  estado.sistema = await api("/api/sistema")
  const { ollama, gpu } = estado.sistema
  Object.assign($("#estado-ollama"), {
    textContent: ollama ? "✓ Ollama está funcionando" : "✗ Ollama está apagado. Ábrelo con el comando «ollama serve».",
    className: ollama ? "bien" : "mal",
  })
  Object.assign($("#estado-gpu"), {
    textContent: gpu ? "✓ Hay tarjeta gráfica NVIDIA o AMD con ROCm (sirve para entrenar)" : "✗ No se detecta GPU NVIDIA ni AMD con ROCm: se puede entrenar solo en modo de prueba (lento) y conversar.",
    className: gpu ? "bien" : "mal",
  })
  $("#menu-equipo summary").textContent = "Estado del equipo" + (ollama ? "" : " · revisar")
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

function rellenarSelector(selector, valores, preferido, etiquetas = {}) {
  const anterior = selector.value
  selector.replaceChildren(...valores.map((v) => el("option", { value: v, textContent: etiquetas[v] || v })))
  selector.value = valores.includes(anterior) ? anterior : (valores.includes(preferido) ? preferido : valores[0] || "")
}

function rellenarPerfiles(perfiles) {
  if ($("#af-perfiles").children.length) return
  $("#af-perfiles").replaceChildren(...perfiles.map((id) => el("label", {},
    el("input", { type: "radio", name: "perfil", value: id, checked: id === "equilibrado" }),
    el("strong", { textContent: PERFILES[id][0] }), el("small", { textContent: PERFILES[id][1] }))))
}

function rellenarSelectores() {
  const { modelos, modelo_qa, afinado } = estado.sistema
  rellenarSelector($("#qa-modelo"), modelos, modelo_qa)
  rellenarSelector($("#af-modelo"), afinado.modelos, "Qwen/Qwen2.5-1.5B-Instruct", MODELOS_BASE)
  rellenarSelector($("#af-cuantizacion"), afinado.cuantizaciones, "Q4_K_M", TAMANOS)
  rellenarPerfiles(afinado.perfiles)
  // En el chat, la IA entrenada por el usuario va la primera
  const propia = estado.resumen && estado.resumen.modelo_afinado
  const esPropia = (nombre) => propia && nombre.split(":")[0] === propia
  const ordenados = [...modelos].sort((a, b) => esPropia(b) - esPropia(a))
  rellenarSelector($("#chat-modelo"), ordenados, ordenados[0],
    Object.fromEntries(modelos.filter(esPropia).map((m) => [m, "★ " + m + " (tu IA entrenada)"])))
}

function pintarResumen() {
  const r = estado.resumen
  // Paso 1
  $("#num-documentos").textContent = "(" + r.documentos.length + ")"
  $("#sin-documentos").classList.toggle("oculto", r.documentos.length > 0)
  $("#lista-documentos").replaceChildren(...r.documentos.map((d) => el("li", {},
    el("span", { textContent: d.nombre + " · " + Math.max(1, Math.round(d.bytes / 1024)) + " KB" }),
    el("button", { type: "button", className: "secundario", textContent: "Quitar", title: "Quitar " + d.nombre,
      onclick: () => borrarDocumento(d.nombre) }))))
  $("#info-rag").textContent = r.fragmentos_rag ? "Preparados " + r.fragmentos_rag + " fragmentos." : "Todavía sin preparar."
  // Paso 3
  const total = r.qa.pendiente + r.qa.aprobado + r.qa.descartado
  $("#resumen-qa").textContent = total ? "(" + total + " en total: " + r.qa.pendiente + " sin revisar, "
    + r.qa.aprobado + " aprobadas, " + r.qa.descartado + " descartadas)" : ""
  $("#info-dataset").textContent = "Se entrenará con " + r.ejemplos + " ejemplos (todo lo que no hayas descartado)."
    + (r.ejemplos < 10 ? " Hacen falta al menos 10: vuelve al paso 2." : "")
  if (!$("#af-nombre").value) $("#af-nombre").value = estado.proyecto + "-ft"
  // Paso 4
  pintarSugerencias()
  // Paso 5
  $("#info-modelo").textContent = r.modelo_afinado ? "Tu IA entrenada: " + r.modelo_afinado : "Todavía no has entrenado ninguna IA (paso 3)."
  $("#lista-paquetes").replaceChildren(...r.exportaciones.map((z) => el("li", {},
    el("span", { textContent: z.nombre + " · " + (z.bytes / 1024 ** 3).toFixed(2) + " GB" }),
    el("a", { href: rutaProyecto("/descargas/" + encodeURIComponent(z.nombre)), textContent: "Descargar" }))))
  marcarPasosHechos()
  rellenarSelectores()
}

// ---------- Proyecto nuevo ----------

const dialogoProyecto = $("#dialogo-proyecto")
const abrirNuevoProyecto = () => dialogoProyecto.showModal()
$("#nuevo-proyecto").onclick = abrirNuevoProyecto
$("#primer-proyecto").onclick = abrirNuevoProyecto
$("#np-ejemplo").onclick = () => {
  $("#np-nombre").value = "harry-potter"
  $("#np-tema").value = "el universo de Harry Potter"
}
dialogoProyecto.onclose = () => intentar(async () => {
  if (dialogoProyecto.returnValue !== "ok") return
  const nombre = $("#np-nombre").value.trim()
  await api("/api/proyectos", { nombre, tema: $("#np-tema").value.trim() })
  $("#np-nombre").value = $("#np-tema").value = ""
  await cargarProyectos(nombre)
})

$("#proyecto").onchange = async () => {
  estado.proyecto = $("#proyecto").value
  localStorage.proyecto = estado.proyecto
  $("#af-nombre").value = ""
  estado.pagina = 0
  nuevaConversacion()
  await refrescarTodo()
}

// Los menús desplegables de la cabecera se cierran al pulsar fuera o con Escape
document.addEventListener("click", (evento) => {
  document.querySelectorAll("header details[open]").forEach((menu) => { if (!menu.contains(evento.target)) menu.open = false })
})
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape") document.querySelectorAll("header details[open]").forEach((menu) => { menu.open = false })
})

// ---------- Tareas ----------

async function lanzar(tarea, parametros) {
  await intentar(() => api(rutaProyecto("/tareas/" + tarea), parametros))
}

const numero = (selector) => Number($(selector).value)

// Paso 1: de una web / de un archivo
document.querySelectorAll("[name=origen]").forEach((opcion) => {
  opcion.onchange = () => {
    const web = document.querySelector("[name=origen]:checked").value === "web"
    $("#form-web").classList.toggle("oculto", !web)
    $("#form-archivo").classList.toggle("oculto", web)
  }
})
$("#scrap-modo").onchange = () => $("#fila-categoria").classList.toggle("oculto", $("#scrap-modo").value !== "categoria")
$("#form-web").onsubmit = (evento) => {
  evento.preventDefault()
  lanzar("scrap", {
    url: $("#scrap-url").value.trim(), modo: $("#scrap-modo").value,
    categoria: $("#scrap-categoria").value.trim(), maximo: numero("#scrap-max"),
  })
}
$("#form-archivo").onsubmit = (evento) => {
  evento.preventDefault()
  intentar(async () => {
    const archivo = $("#subir-archivo").files[0]
    if (!archivo) throw new Error("Primero elige un archivo")
    const formulario = new FormData()
    formulario.append("archivo", archivo)
    const respuesta = await fetch(rutaProyecto("/subir"), { method: "POST", body: formulario })
    const cuerpo = await respuesta.json()
    if (!respuesta.ok) throw new Error(cuerpo.error)
    avisar(cuerpo.mensaje)
    $("#subir-archivo").value = ""
    await refrescarTodo()
  })
}
$("#btn-indexar").onclick = () => lanzar("indexar", {})

async function borrarDocumento(nombre) {
  if (!(await confirmar("¿Quitar «" + nombre + "» de tus documentos?"))) return
  await intentar(async () => {
    await api(rutaProyecto("/documentos/" + encodeURIComponent(nombre)), undefined, "DELETE")
    await refrescarTodo()
  })
}

// Paso 2 y 3
$("#btn-qa").onclick = () => lanzar("qa", {
  modelo: $("#qa-modelo").value, preguntas_por_fragmento: numero("#qa-cantidad"), max_fragmentos: numero("#qa-max"),
})
$("#btn-afinar").onclick = () => lanzar("afinar", {
  modelo_hf: $("#af-modelo").value, perfil: document.querySelector("[name=perfil]:checked").value,
  cuantizacion: $("#af-cuantizacion").value, nombre: $("#af-nombre").value.trim(),
})
// Paso 5
$("#btn-exportar").onclick = () => lanzar("exportar", {})
$("#btn-importar").onclick = () => lanzar("importar", { ruta: $("#importar-ruta").value })
$("#dock-cancelar").onclick = () => intentar(() => api("/api/cancelar", {}))

// Barra de la tarea en curso
function pintarTarea(tarea) {
  const enCurso = tarea.estado === "en_curso"
  $("#dock").className = tarea.estado
  const nombre = NOMBRES_TAREA[tarea.nombre]
  $("#dock-titulo").textContent = !nombre ? "Sin tareas en curso"
    : enCurso ? nombre + "..." : nombre + " · " + RESULTADO_TAREA[tarea.estado]
  $("#dock-barra").value = tarea.progreso
  $("#dock-porcentaje").textContent = nombre ? Math.round(tarea.progreso) + " %" : ""
  $("#dock-mensaje").textContent = tarea.mensaje || ""
  $("#dock-cancelar").classList.toggle("oculto", !enCurso)
  document.querySelectorAll("[data-tarea]").forEach((boton) => { boton.disabled = enCurso })
  // Al empezar o terminar se avisa (también a lectores de pantalla) y se refrescan los datos
  if (estado.tareaActual !== tarea.estado && nombre) {
    $("#anuncio").textContent = $("#dock-titulo").textContent + (tarea.estado === "error" ? ": " + tarea.mensaje : "")
    if (tarea.estado === "error") avisar(tarea.mensaje, true)
    if (estado.tareaActual === "en_curso") refrescarTodo()
  }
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

// ---------- Paso 2: revisar preguntas ----------

const TAMANO_PAGINA = 10

async function cargarQa() {
  const consulta = new URLSearchParams({ estado: estado.filtro, texto: $("#qa-buscar").value.trim(), pagina: estado.pagina })
  const { total, filas } = await api(rutaProyecto("/qa?" + consulta))
  const paginas = Math.max(1, Math.ceil(total / TAMANO_PAGINA))
  $("#lista-qa").replaceChildren(...(filas.length ? filas.map(elementoQa)
    : [el("li", { className: "ayuda", textContent: "No hay preguntas que mostrar." })]))
  $("#qa-pagina").textContent = "Página " + (estado.pagina + 1) + " de " + paginas
  $("#qa-anterior").disabled = estado.pagina === 0
  $("#qa-siguiente").disabled = estado.pagina + 1 >= paginas
}

function elementoQa(fila) {
  const cambiar = (cambios) => intentar(async () => {
    await api(rutaProyecto("/qa/" + fila.id), cambios)
    await refrescarTodo()
  })
  const elemento = el("li", { className: fila.estado },
    el("div", { className: "pregunta", textContent: fila.pregunta }),
    el("div", { className: "respuesta", textContent: fila.respuesta }),
    el("div", { className: "meta", textContent: ESTADOS_QA[fila.estado] + " · " + (ORIGENES_QA[fila.origen] || fila.origen) + (fila.fuente ? " · " + fila.fuente : "") }),
    el("div", { className: "acciones" },
      el("button", { type: "button", className: "secundario", textContent: "👍 Está bien", onclick: () => cambiar({ estado: "aprobado" }) }),
      el("button", { type: "button", className: "secundario", textContent: "👎 No sirve", onclick: () => cambiar({ estado: "descartado" }) }),
      el("button", { type: "button", className: "secundario", textContent: "Editar", onclick: () => editarQa(elemento, fila, cambiar) })))
  return elemento
}

function editarQa(elemento, fila, cambiar) {
  const pregunta = el("textarea", { value: fila.pregunta, etiqueta: "Pregunta" })
  const respuesta = el("textarea", { value: fila.respuesta, etiqueta: "Respuesta" })
  elemento.replaceChildren(pregunta, respuesta, el("div", { className: "acciones" },
    el("button", { type: "button", textContent: "Guardar", onclick: () => cambiar({ pregunta: pregunta.value, respuesta: respuesta.value, estado: "aprobado" }) }),
    el("button", { type: "button", className: "secundario", textContent: "Cancelar", onclick: () => intentar(cargarQa) })))
  pregunta.focus()
}

$("#qa-filtro").onchange = () => { estado.filtro = $("#qa-filtro").value; estado.pagina = 0; intentar(cargarQa) }
$("#qa-buscar").oninput = () => { estado.pagina = 0; intentar(cargarQa) }
$("#qa-anterior").onclick = () => { estado.pagina--; intentar(cargarQa) }
$("#qa-siguiente").onclick = () => { estado.pagina++; intentar(cargarQa) }

// ---------- Paso 3: gráfica del error ----------

function dibujarGrafica() {
  const lienzo = $("#grafica")
  const g = lienzo.getContext("2d")
  const { width: ancho, height: alto } = lienzo
  const margen = 36
  g.clearRect(0, 0, ancho, alto)
  g.fillStyle = "#5e5575"
  g.font = "13px sans-serif"
  if (metricas.length < 2) {
    g.fillText("La gráfica aparecerá cuando empiece el entrenamiento", margen, alto / 2)
    return
  }
  const pasos = metricas.map((m) => m.paso), perdidas = metricas.map((m) => m.loss)
  const [maxPaso, maxLoss, minLoss] = [Math.max(...pasos), Math.max(...perdidas), Math.min(...perdidas)]
  const x = (paso) => margen + (paso / maxPaso) * (ancho - margen * 2)
  const y = (loss) => alto - margen - ((loss - minLoss) / ((maxLoss - minLoss) || 1)) * (alto - margen * 2)
  g.strokeStyle = "#5b3f94"
  g.lineWidth = 2
  g.beginPath()
  metricas.forEach((m, i) => (i ? g.lineTo(x(m.paso), y(m.loss)) : g.moveTo(x(m.paso), y(m.loss))))
  g.stroke()
  g.fillText("error " + maxLoss.toFixed(2), 4, margen)
  g.fillText(minLoss.toFixed(2), 4, alto - margen)
  g.fillText("paso " + maxPaso, ancho - margen - 40, alto - 10)
  // Alternativa en texto para quien no ve la gráfica
  const texto = "El error ha pasado de " + perdidas[0].toFixed(2) + " a " + perdidas[perdidas.length - 1].toFixed(2)
    + (perdidas[perdidas.length - 1] < perdidas[0] ? ": está aprendiendo." : ".")
  $("#info-loss").textContent = texto + " Cuanto más baja la línea, mejor."
  lienzo.setAttribute("aria-label", "Gráfica del error del modelo. " + texto)
}

// ---------- Paso 4: chat ----------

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
  anadirBurbuja("sistema", "Escribe una pregunta o elige una de abajo.")
  pintarSugerencias()
}

// Preguntas de ejemplo a partir del nombre de los primeros documentos
function pintarSugerencias() {
  const documentos = estado.resumen ? estado.resumen.documentos.slice(0, 3) : []
  $("#sugerencias").replaceChildren(...documentos.map((d) => {
    const tema = d.nombre.replace(/\.md$/, "").replace(/-/g, " ")
    return el("button", { type: "button", textContent: "Cuéntame sobre " + tema, onclick: () => enviarPregunta("Cuéntame sobre " + tema) })
  }))
  $("#sugerencias").classList.toggle("oculto", historial.length > 0)
}

$("#chat-nueva").onclick = () => { nuevaConversacion(); $("#texto").focus() }
$("#formulario").onsubmit = (evento) => {
  evento.preventDefault()
  enviarPregunta($("#texto").value.trim())
}

function enviarPregunta(pregunta) {
  if (!pregunta || respuestaActiva) return
  if (!estado.proyecto) return avisar("Crea o elige un proyecto primero", true)
  if (!$("#chat-modelo").value) return avisar("No hay ninguna IA en Ollama. Comprueba que está encendido.", true)
  if (!ws || ws.readyState !== WebSocket.OPEN) return avisar("Sin conexión con el servidor", true)

  $("#mensajes").querySelector(".sistema")?.remove()
  anadirBurbuja("yo", pregunta)
  const burbuja = anadirBurbuja("ia", "Pensando...")
  respuestaActiva = { id: ++contadorChat, burbuja, texto: "", pregunta, modelo: $("#chat-modelo").value, fuentes: [] }
  ws.send(JSON.stringify({
    tipo: "pregunta", id: respuestaActiva.id, proyecto: estado.proyecto, modelo: respuestaActiva.modelo,
    rag: $("#chat-rag").checked, pregunta, historial: historial.slice(),
  }))
  $("#texto").value = ""
  $("#sugerencias").classList.add("oculto")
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
    if (activa.fuentes.length) activa.burbuja.append(el("div", { className: "fuentes", textContent: "Documentos consultados: " + activa.fuentes.join(", ") }))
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
    caja.replaceChildren(el("span", { className: "ayuda", textContent: valoracion === 1 ? "¡Gracias! Se usará para mejorar la IA." : "Gracias por avisar." }))
    refrescarTodo()
  })
  caja.append(
    el("span", { className: "ayuda", textContent: "¿Fue útil?" }),
    el("button", { type: "button", className: "secundario", textContent: "👍 Sí", onclick: () => enviar(1) }),
    el("button", { type: "button", className: "secundario", textContent: "👎 No", onclick: () => {
      const correccion = el("textarea", { etiqueta: "Respuesta correcta (opcional)", placeholder: "Si lo sabes, escribe la respuesta correcta (opcional)" })
      caja.replaceChildren(correccion, el("button", { type: "button", textContent: "Enviar", onclick: () => enviar(-1, correccion.value) }))
      correccion.focus()
    } }))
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
