// Prueba de la interfaz con un navegador simulado (jsdom) contra el servidor PHP real.
// NO es un navegador real: no comprueba el aspecto ni el arrastre con el ratón, sí la lógica de la página.
// jsdom solo se usa aquí:  npm install jsdom
// Uso:  NODE_PATH=<carpeta con node_modules> node "004-pruebas interfaz.js"
const { JSDOM, CookieJar, VirtualConsole, requestInterceptor } = require("jsdom")
const { spawn } = require("child_process")
const fs = require("fs"), os = require("os"), path = require("path")

const PROYECTO = process.env.RUTA_PROYECTO || path.resolve(__dirname, "..", "..", "proyecto")
const PUERTO = 8097
const BASE = "http://127.0.0.1:" + PUERTO + "/"
const resultados = { ok: 0, fallo: 0 }
let errores = []

function comprobar(condicion, texto, detalle) {
  resultados[condicion ? "ok" : "fallo"]++
  console.log((condicion ? "OK    " : "FALLO ") + texto + (detalle !== undefined && detalle !== "" ? " -> " + detalle : ""))
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
async function hasta(condicion, ms = 8000) {
  const fin = Date.now() + ms
  while (Date.now() < fin) {
    try { if (condicion()) return true } catch (e) { /* aún no */ }
    await esperar(40)
  }
  return false
}
const soloLocal = requestInterceptor((p) => { if (!p.url.startsWith(BASE)) return new Response("", { status: 204 }) })

function clienteHttp(jar) {
  return async (url, opciones = {}) => {
    const absoluta = new URL(url, BASE).href
    const r = await fetch(absoluta, Object.assign({}, opciones, { headers: Object.assign({}, opciones.headers, { cookie: jar.getCookieStringSync(absoluta) }) }))
    for (const c of r.headers.getSetCookie()) jar.setCookieSync(c, absoluta)
    return r
  }
}

async function sesion(email) {
  const jar = new CookieJar()
  const pedir = clienteHttp(jar)
  const r = await pedir("api/002-sesion.php?accion=login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email + "@cardomarino.example", password: "Thistle2026!" }) })
  if (!r.ok) throw new Error("login " + email)
  return { jar, api: async (ruta) => (await pedir(ruta)).json() }
}

async function abrir(s) {
  const consola = new VirtualConsole()
  consola.on("jsdomError", (e) => { if (!/navigation|Could not load/i.test(e.message)) errores.push(e.message.slice(0, 160)) })
  consola.on("error", (...a) => errores.push(a.join(" ").slice(0, 160)))
  const dom = await JSDOM.fromURL(BASE + "index.html", {
    runScripts: "dangerously", resources: { interceptors: [soloLocal] }, pretendToBeVisual: true, cookieJar: s.jar, virtualConsole: consola,
    beforeParse(w) {
      w.fetch = clienteHttp(s.jar)
      w.addEventListener("error", (e) => errores.push(e.message))
      w.addEventListener("unhandledrejection", (e) => errores.push(String(e.reason && e.reason.message)))
    }
  })
  if (dom.window.document.readyState !== "complete") await new Promise((r) => dom.window.addEventListener("load", r))
  await hasta(() => dom.window.document.querySelector("#nombreUsuario").textContent !== "")
  return dom.window
}

const boton = (w, selector, texto) => [...w.document.querySelectorAll(selector + " button")].find((b) => b.textContent === texto)
const lanzar = (w, nodo, tipo, x) => {
  const evento = new w.Event(tipo, { cancelable: true, bubbles: tipo !== "change" })
  if (x !== undefined) Object.defineProperty(evento, "clientX", { value: x })
  return nodo.dispatchEvent(evento)
}
const botonQueEmpieza = (w, texto) => [...w.document.querySelectorAll("#modalBotones button")].find((b) => b.textContent.startsWith(texto))

// jsdom no calcula posiciones: se finge que cada columna de día mide 40 px
function medirColumnas(d) {
  [...d.querySelectorAll(".calendario thead th")].forEach((th, i) => { th.getBoundingClientRect = () => ({ left: i * 40, right: (i + 1) * 40 }) })
}
const enDia = (n) => (n + 1) * 40 + 20     // x del ratón sobre el día n (0 = hoy)

// Arrastrar fechas en el calendario, arrastrar en el plano y cambiar desde el formulario
async function pruebasArrastre(recepcion, w) {
  const d = w.document
  const modalAbierto = () => d.querySelector("#modal").classList.contains("abierto")
  const ver = async (id) => (await recepcion.api("api/005-reservas.php?accion=ver&id=" + id)).reserva
  const datos = await recepcion.api("api/006-tablero.php?dias=14")
  const mas = (iso, n) => { const f = new Date(iso + "T00:00:00Z"); f.setUTCDate(f.getUTCDate() + n); return f.toISOString().slice(0, 10) }
  const dias = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000)

  // ----- Calendario: cambiar de fecha -----
  let elegida = null
  for (const r of datos.calendario.reservas.filter((x) => x.estado === "confirmada" && x.fecha_entrada > datos.hoy)) {
    const s = await recepcion.api("api/005-reservas.php?accion=simular&id=" + r.id + "&fecha_entrada=" + mas(r.fecha_entrada, 1) + "&fecha_salida=" + mas(r.fecha_salida, 1))
    if (s.ok) { elegida = r; break }
  }
  comprobar(!!elegida, "hay una reserva que se puede atrasar un día", elegida && "#" + elegida.id)
  const antes = await ver(elegida.id)
  const fila = () => d.querySelector('.calendario tr[data-habitacion="' + elegida.habitacion_id + '"]')
  const celda = () => [...fila().querySelectorAll("td.movible")].find((td) => td.title.includes(elegida.cliente))
  const desde = dias(datos.hoy, elegida.fecha_entrada)
  medirColumnas(d)
  lanzar(w, celda(), "dragstart", enDia(desde))
  lanzar(w, fila().querySelector("td"), "dragover", enDia(desde + 1))
  lanzar(w, fila().querySelector("td"), "drop", enDia(desde + 1))
  comprobar(await hasta(modalAbierto), "arrastrar hacia un lado pide confirmación con las fechas de antes y de ahora", d.querySelector("#modalTexto").textContent.replace(/\n/g, " / "))
  comprobar(d.querySelector("#modalTexto").textContent.includes("(sin cambios)") && /Antes: [\s\S]*Ahora: /.test(d.querySelector("#modalTexto").textContent), "indica que la habitación no cambia")
  boton(w, "#modalBotones", "Cancelar").click()
  await esperar(300)
  comprobar((await ver(elegida.id)).fecha_entrada === antes.fecha_entrada, "al cancelar, las fechas no cambian")
  d.querySelector("#toasts").textContent = ""
  lanzar(w, celda(), "dragstart", enDia(desde))
  lanzar(w, fila().querySelector("td"), "drop", enDia(desde + 1))
  await hasta(modalAbierto)
  ;(botonQueEmpieza(w, "Cambiar y recalcular") || botonQueEmpieza(w, "Confirmar cambio")).click()
  await hasta(() => /Reserva actualizada/.test(d.querySelector("#toasts").textContent))
  const despues = await ver(elegida.id)
  comprobar(despues.fecha_entrada === mas(antes.fecha_entrada, 1) && despues.fecha_salida === mas(antes.fecha_salida, 1) && despues.habitacion_id === antes.habitacion_id,
    "la estancia se desplaza un día con las mismas noches", despues.fecha_entrada + " a " + despues.fecha_salida)
  await esperar(300)

  // ----- Calendario: con el huésped dentro no se mueve la entrada -----
  const dentro = datos.calendario.reservas.find((x) => x.estado === "check-in")
  const filaDentro = d.querySelector('.calendario tr[data-habitacion="' + dentro.habitacion_id + '"]')
  d.querySelector("#toasts").textContent = ""
  medirColumnas(d)
  lanzar(w, filaDentro.querySelector("td.r-check-in"), "dragstart", enDia(0))
  lanzar(w, filaDentro.querySelector("td"), "drop", enDia(2))
  await esperar(300)
  comprobar(!modalAbierto() && /huésped ya está dentro/.test(d.querySelector("#toasts").textContent), "con check-in, mover de fecha solo avisa de que no se puede")

  // ----- Plano: habitación ocupada sobre una disponible -----
  const casillaDe = (numero) => [...d.querySelectorAll(".hab")].find((b) => b.querySelector("strong").textContent === String(numero))
  let origen = null, libre = null
  for (const o of datos.habitaciones.filter((h) => h.reserva_id)) {
    for (const h of datos.habitaciones.filter((x) => x.estado === "disponible")) {
      const s = await recepcion.api("api/005-reservas.php?accion=simular&id=" + o.reserva_id + "&habitacion_id=" + h.id)
      if (s.ok) { origen = o; libre = h; break }
    }
    if (origen) break
  }
  comprobar(!!origen && casillaDe(origen.numero).draggable === true, "en el plano las habitaciones ocupadas se pueden arrastrar", origen && origen.numero + " -> " + libre.numero)
  const sucia = datos.habitaciones.find((h) => h.estado === "sucia" || h.estado === "mantenimiento")
  lanzar(w, casillaDe(origen.numero), "dragstart")
  const rechaza = lanzar(w, casillaDe(sucia.numero), "dragover")
  comprobar(rechaza === true && !casillaDe(sucia.numero).classList.contains("destino"), "no se puede soltar sobre una habitación que no está disponible", sucia.estado)
  const acepta = !lanzar(w, casillaDe(libre.numero), "dragover")
  comprobar(acepta && casillaDe(libre.numero).classList.contains("destino"), "la disponible se resalta como destino")
  d.querySelector("#toasts").textContent = ""
  lanzar(w, casillaDe(libre.numero), "drop")
  comprobar(await hasta(modalAbierto), "soltar en el plano pide confirmación", d.querySelector("#modalTexto").textContent.replace(/\n/g, " / "))
  ;(botonQueEmpieza(w, "Mantener precio") || botonQueEmpieza(w, "Confirmar cambio")).click()
  await hasta(() => /Reserva actualizada/.test(d.querySelector("#toasts").textContent))
  comprobar((await ver(origen.reserva_id)).habitacion_id === libre.id, "el huésped pasa a la habitación nueva")
  comprobar(await hasta(() => casillaDe(libre.numero).classList.contains("ocupada") && casillaDe(origen.numero).classList.contains("sucia")),
    "el plano se actualiza: la nueva ocupada y la antigua sucia")

  // ----- Formulario "Modificar", sin arrastrar -----
  casillaDe(libre.numero).click()
  await hasta(() => !!boton(w, "#panelCuerpo", "Modificar"))
  boton(w, "#panelCuerpo", "Modificar").click()
  await hasta(() => d.querySelector("#panelEtiqueta").textContent.startsWith("MODIFICAR"))
  const salida = d.querySelectorAll("#panelCuerpo input[type=date]")[1]
  const previa = await ver(origen.reserva_id)
  salida.value = mas(previa.fecha_salida, 1)
  d.querySelector("#toasts").textContent = ""
  boton(w, "#panelPie", "Guardar cambios").click()
  comprobar(await hasta(() => modalAbierto() && !!botonQueEmpieza(w, "Mantener precio") && !!botonQueEmpieza(w, "Cambiar y recalcular")),
    "cambiar fechas en el formulario también enseña las dos tarifas", [...d.querySelectorAll("#modalBotones button")].map((b) => b.textContent).join(" | "))
  botonQueEmpieza(w, "Mantener precio").click()
  await hasta(() => /Reserva actualizada/.test(d.querySelector("#toasts").textContent))
  const final = await ver(origen.reserva_id)
  comprobar(final.fecha_salida === mas(previa.fecha_salida, 1) && final.importe_total === previa.importe_total, "se guardan las fechas con el precio mantenido")
  await esperar(300)

  // ----- Check-out sin volver arriba -----
  await irA(w, "#recepcion/reservas")
  await irA(w, "#recepcion/tablero")
  const escenario = d.querySelector("#escenario")
  escenario.scrollTop = 500
  d.querySelector("#toasts").textContent = ""
  w.eval("cambiarEstadoReserva(" + origen.reserva_id + ", 'check-out')")
  await hasta(() => /Check-out hecho/.test(d.querySelector("#toasts").textContent))
  await esperar(400)
  comprobar(escenario.scrollTop === 500 && casillaDe(libre.numero).classList.contains("sucia"), "tras un check-out la página se actualiza y no vuelve arriba", escenario.scrollTop)
}

async function irA(w, ruta) {
  w.location.hash = ruta
  await esperar(120)
  await hasta(() => !w.document.querySelector("#escenario").textContent.startsWith("Cargando"))
  await esperar(150)
}

async function pruebas() {
  // ---------- Todas las pantallas con cada rol ----------
  for (const email of ["lucia.ferrer", "sergio.molina", "pablo.navarro", "rosa.delgado"]) {
    const w = await abrir(await sesion(email))
    const d = w.document
    const rutas = []
    for (const modulo of [...d.querySelectorAll("#listaModulos a")].map((a) => a.getAttribute("href"))) {
      await irA(w, modulo)
      rutas.push(...[...d.querySelectorAll("#listaVistas a")].map((a) => a.getAttribute("href")))
    }
    let fallidas = []
    for (const ruta of rutas) {
      const antes = errores.length
      await irA(w, ruta)
      const texto = d.querySelector("#escenario").textContent
      if (texto.includes("No se ha podido cargar") || errores.length !== antes || texto.length < 20) fallidas.push(ruta + " " + errores.slice(antes).join(" "))
    }
    comprobar(fallidas.length === 0, email + ": sus " + rutas.length + " pantallas se dibujan sin errores", fallidas.join(" | ").slice(0, 200))
    w.close()
  }

  // ---------- Arrastrar una reserva a otra habitación ----------
  const recepcion = await sesion("sergio.molina")
  const w = await abrir(recepcion)
  const d = w.document
  await irA(w, "#recepcion/tablero")
  await hasta(() => d.querySelectorAll(".calendario tbody tr").length === 50)
  comprobar(d.querySelectorAll(".calendario td.movible").length > 0 && d.querySelector(".calendario td.movible").getAttribute("draggable") === "true",
    "las reservas confirmadas o con check-in se pueden arrastrar", d.querySelectorAll(".calendario td.movible").length)
  comprobar([...d.querySelectorAll(".calendario td.r-check-out")].every((td) => !td.hasAttribute("draggable")), "las ya terminadas no")

  // Se busca una reserva confirmada y una habitación a la que se pueda mover
  const datos = await recepcion.api("api/006-tablero.php?dias=14")
  let elegida = null, destino = null
  for (const r of datos.calendario.reservas.filter((x) => x.estado === "confirmada" && x.fecha_entrada > datos.hoy)) {
    for (const h of datos.habitaciones) {
      if (h.id === r.habitacion_id) continue
      const s = await recepcion.api("api/005-reservas.php?accion=simular&id=" + r.id + "&habitacion_id=" + h.id)
      if (s.ok && s.importe_nuevo !== s.importe_actual) { elegida = r; destino = h; break }
    }
    if (elegida) break
  }
  comprobar(!!elegida, "hay una reserva que se puede mover en los datos de ejemplo", elegida && ("#" + elegida.id + " a la " + destino.numero))

  const fila = (idHab) => d.querySelector('.calendario tr[data-habitacion="' + idHab + '"]')
  const celda = () => [...fila(elegida.habitacion_id).querySelectorAll("td.movible")].find((td) => td.title.includes(elegida.cliente))
  const arrastrar = () => {
    lanzar(w, celda(), "dragstart")
    lanzar(w, fila(destino.id).querySelector("td"), "dragover")
    const resaltada = fila(destino.id).classList.contains("destino")
    lanzar(w, fila(destino.id).querySelector("td"), "drop")
    return resaltada
  }
  comprobar(arrastrar(), "al pasar por encima, la fila de destino se resalta")
  comprobar(await hasta(() => d.querySelector("#modal").classList.contains("abierto")), "al soltar pide confirmación", d.querySelector("#modalTexto").textContent.slice(0, 110))
  const opciones = [...d.querySelectorAll("#modalBotones button")].map((b) => b.textContent)
  comprobar(opciones.length === 3 && /^Mantener precio · .*€/.test(opciones[1]) && /^Cambiar y recalcular · .*€/.test(opciones[2]) && opciones[1].split("·")[1] !== opciones[2].split("·")[1],
    "ofrece las dos tarifas, cada una con su precio", opciones.join(" | "))
  boton(w, "#modalBotones", "Cancelar").click()
  await esperar(400)
  let ver = await recepcion.api("api/005-reservas.php?accion=ver&id=" + elegida.id)
  comprobar(ver.reserva.habitacion_id === elegida.habitacion_id, "si se cancela, no cambia nada")

  arrastrar()
  await hasta(() => d.querySelector("#modal").classList.contains("abierto"))
  d.querySelector("#escenario").scrollTop = 600
  d.querySelector(".calendario").scrollTop = 200
  botonQueEmpieza(w, "Mantener precio").click()
  const precio = ver.reserva.importe_total
  comprobar(await hasta(() => /Reserva actualizada/.test(d.querySelector("#toasts").textContent)), "al confirmar aparece el aviso")
  ver = await recepcion.api("api/005-reservas.php?accion=ver&id=" + elegida.id)
  comprobar(ver.reserva.habitacion_id === destino.id && ver.reserva.importe_total === precio, "la reserva queda en la nueva habitación y con el mismo precio", ver.reserva.habitacion)
  comprobar(await hasta(() => fila(destino.id) && fila(destino.id).textContent.includes(elegida.cliente)), "el calendario se redibuja con la reserva en su nueva fila")
  await esperar(150)
  comprobar(d.querySelector("#escenario").scrollTop === 600 && d.querySelector(".calendario").scrollTop === 200,
    "la página y el calendario se quedan donde estaban", d.querySelector("#escenario").scrollTop + " / " + d.querySelector(".calendario").scrollTop)

  await pruebasArrastre(recepcion, w)

  // ---------- Reservas desde la habitación ----------
  const casilla = [...d.querySelectorAll(".hab")].find((b) => b.querySelector("strong").textContent === destino.numero)
  casilla.click()
  comprobar(await hasta(() => /Reservas de esta habitación/.test(d.querySelector("#panelCuerpo").textContent) && !!boton(w, "#panelCuerpo", "Modificar")),
    "al pulsar una habitación salen sus reservas con Detalle y Modificar")
  boton(w, "#panelCuerpo", "Detalle").click()
  comprobar(await hasta(() => d.querySelector("#panelEtiqueta").textContent.startsWith("RESERVA #") && !!boton(w, "#panelPie", "Modificar")), "se abre el detalle de la reserva, con Modificar")
  boton(w, "#panelPie", "Modificar").click()
  comprobar(await hasta(() => d.querySelector("#panelEtiqueta").textContent.startsWith("MODIFICAR")), "se abre el formulario de modificación")
  const idModificada = parseInt(d.querySelector("#panelEtiqueta").textContent.split("#")[1])
  const selects = d.querySelectorAll("#panelCuerpo select")
  const canalNuevo = selects[2].value === "telefono" ? "web" : "telefono"
  selects[2].value = canalNuevo
  d.querySelector("#toasts").textContent = ""
  boton(w, "#panelPie", "Guardar cambios").click()
  await hasta(() => /Reserva actualizada/.test(d.querySelector("#toasts").textContent))
  comprobar(!d.querySelector("#modal").classList.contains("abierto"), "cambiar solo el canal no pide elegir tarifa")
  ver = await recepcion.api("api/005-reservas.php?accion=ver&id=" + idModificada)
  comprobar(ver.reserva.canal === canalNuevo, "los cambios se guardan", "canal " + ver.reserva.canal)

  casilla.isConnected || await hasta(() => d.querySelectorAll(".hab").length === 50)
  const otra = await recepcion.api("api/005-reservas.php?accion=ver&id=" + idModificada)
  await irA(w, "#recepcion/reservas")
  await irA(w, "#recepcion/tablero")
  ;[...d.querySelectorAll(".hab")].find((b) => b.querySelector("strong").textContent === otra.reserva.habitacion).click()
  await hasta(() => !!boton(w, "#panelCuerpo", "Modificar"))
  boton(w, "#panelCuerpo", "Modificar").click()
  await hasta(() => d.querySelector("#panelEtiqueta").textContent.startsWith("MODIFICAR"))
  boton(w, "#panelCuerpo", "Editar datos del cliente").click()
  comprobar(await hasta(() => d.querySelector("#panelEtiqueta").textContent === "EDITAR" && d.querySelector("#panelCuerpo").textContent.includes("Documento")),
    "desde la reserva se pueden editar los datos del cliente")
  d.querySelector("#panelCerrar").click()

  // ---------- Avería: buscador, desplegable y zonas ----------
  boton(w, "#escenario", "Avisar de avería").click()
  await hasta(() => d.querySelector("#panelEtiqueta").textContent === "AVERÍA")
  const buscar = d.querySelector("#panelCuerpo input[type=search]")
  const sugerencias = () => [...d.querySelectorAll(".sugerencia")].map((b) => b.textContent)
  buscar.value = "agua"
  lanzar(w, buscar, "input")
  comprobar(sugerencias().includes("Grifo") && sugerencias().includes("Cisterna"), "el buscador sugiere por palabras relacionadas ('agua')", sugerencias().join(", "))
  buscar.value = "television"
  lanzar(w, buscar, "input")
  comprobar(sugerencias().includes("Televisión"), "encuentra aunque se escriba sin tildes", sugerencias().join(", "))
  buscar.value = "zzzz"
  lanzar(w, buscar, "input")
  comprobar(sugerencias().length === 0 && /Nada parecido/.test(d.querySelector(".sugerencias").textContent), "si no hay nada parecido, lo dice")
  buscar.value = "grif"
  lanzar(w, buscar, "input")
  d.querySelector(".sugerencia").click()
  const [tipoLugar, , zona, elemento] = d.querySelectorAll("#panelCuerpo select")
  comprobar(elemento.selectedOptions[0].textContent === "Grifo" && elemento.querySelectorAll("optgroup").length === 7,
    "pulsar una sugerencia la elige en el desplegable (agrupado en 7 categorías)")
  comprobar(!!d.querySelector("#panelCuerpo textarea"), "se mantiene el cuadro de texto para aclaraciones")
  tipoLugar.value = "zona"
  lanzar(w, tipoLugar, "change")
  comprobar(!zona.closest("label").classList.contains("oculto"), "al elegir 'Zona común' aparece la lista de zonas", zona.options.length - 1 + " zonas")
  zona.value = [...zona.options].find((o) => o.textContent === "Gimnasio").value
  d.querySelector("#panelCuerpo textarea").value = "El grifo del vestuario no cierra"
  d.querySelector("#toasts").textContent = ""
  boton(w, "#panelPie", "Registrar avería").click()
  comprobar(await hasta(() => /Avería registrada.*zona/.test(d.querySelector("#toasts").textContent)), "se registra la avería de la zona")
  await irA(w, "#operaciones/averias")
  await hasta(() => d.querySelectorAll("tbody tr").length > 0)
  comprobar([...d.querySelectorAll("tbody tr")].some((tr) => tr.cells[0].textContent === "Gimnasio" && tr.cells[1].textContent === "Grifo: El grifo del vestuario no cierra"),
    "aparece en la lista con su zona, el objeto y la aclaración")
  w.close()

  // ---------- Limpieza ----------
  const wl = await abrir(await sesion("rosa.delgado"))
  await irA(wl, "#operaciones/estado")
  await hasta(() => wl.document.querySelectorAll(".hab").length === 50)
  comprobar(wl.document.querySelectorAll(".calendario").length === 0 && !!boton(wl, "#escenario", "Avisar de avería"), "limpieza puede avisar de averías y no ve el calendario")
  wl.document.querySelector(".hab").click()
  await esperar(500)
  comprobar(!/Reservas de esta habitación/.test(wl.document.querySelector("#panelCuerpo").textContent), "limpieza no ve las reservas de la habitación")
  wl.close()
}

async function principal() {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), "ui_"))
  fs.cpSync(PROYECTO, carpeta, { recursive: true, filter: (f) => !f.endsWith(".db") && !f.includes("exportaciones") && !f.endsWith("pruebas") })
  if (await fetch(BASE).then(() => true).catch(() => false)) { console.error("Puerto " + PUERTO + " ocupado"); process.exit(1) }
  const ext = process.env.SQLITE_EXT
  const servidor = spawn("php", [].concat(ext ? ["-d", "extension=" + ext] : [], ["-S", "127.0.0.1:" + PUERTO, "-t", carpeta]),
    { env: Object.assign({}, process.env, { PHP_CLI_SERVER_WORKERS: "8" }), stdio: "ignore", detached: true })
  await esperar(1200)
  try {
    await pruebas()
  } finally {
    try { process.kill(-servidor.pid) } catch (e) { servidor.kill() }
    fs.rmSync(carpeta, { recursive: true, force: true })
  }
  comprobar(errores.length === 0, "ningún error de JavaScript en toda la sesión", errores.slice(0, 4).join(" | "))
  console.log("\nRESULTADO: " + resultados.ok + " de " + (resultados.ok + resultados.fallo) + " comprobaciones correctas")
  process.exit(resultados.fallo ? 1 : 0)
}

principal().catch((e) => { console.error("FALLO GENERAL", e); process.exit(1) })
