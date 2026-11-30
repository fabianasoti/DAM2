/** Une todo: una sola lista de acciones que usan el menú, la barra, el teclado y el menú contextual. */
import { abrirEpub } from "./002-epub.js";
import { ErrorLibro } from "./001-zip.js";
import * as pref from "./003-preferencias.js";
import * as biblioteca from "./004-biblioteca.js";
import { Lector } from "./005-lector.js";
import { Menus } from "./006-menus.js";
import { iniciarEstante } from "./008-estante.js";

const $ = (s) => document.querySelector(s);
const crear = (etiqueta, texto = "", atributos = {}) => {
  const e = document.createElement(etiqueta);
  e.textContent = texto;
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  return e;
};
const boton = (texto, alPulsar, atributos = {}) => {
  const b = crear("button", texto, { type: "button", ...atributos });
  b.addEventListener("click", alPulsar);
  return b;
};

let ajustes = pref.cargarAjustes();
let registro = null; // libro abierto en la biblioteca
let guardado = 0;
const lector = new Lector($("#visor"), $("#hoja"), alCambiarPosicion);
lector.subrayadosDe = (capitulo) => (registro?.subrayados || []).filter((s) => s.capitulo === capitulo);

/* ---------- Mensajes ---------- */
let borrado = 0;
function avisar(mensaje, esError = false) {
  const aviso = $("#aviso");
  aviso.textContent = mensaje;
  aviso.classList.toggle("error", esError);
  aviso.hidden = false;
  clearTimeout(borrado);
  // Los errores se quedan hasta que se cierran; los demás avisos se van solos.
  if (!esError) borrado = setTimeout(() => { aviso.hidden = true; }, 4000);
  else aviso.append(" ", boton("Entendido", () => { aviso.hidden = true; }));
}

function dialogo(titulo, contenido, botones = [["Cerrar", null]]) {
  const d = crear("dialog");
  const pie = crear("div", "", { class: "pie-dialogo" });
  return new Promise((resolver) => {
    const cerrar = (valor) => { d.remove(); resolver(valor); };
    for (const [texto, valor, clase] of botones) pie.append(boton(texto, () => cerrar(valor), { class: clase || "" }));
    d.append(crear("h2", titulo), ...contenido, pie);
    d.addEventListener("cancel", () => cerrar(null));
    document.body.append(d);
    if (d.showModal) d.showModal();
    else d.setAttribute("open", "");
  });
}

const estante = iniciarEstante({ abrir: (datos, libro) => abrirBuffer(datos, libro), dialogo, avisar, crear, boton });

/* ---------- Abrir y cerrar libros ---------- */
const nuevoRegistro = (id, libro, buffer) => ({
  id, titulo: libro.titulo, autor: libro.autor, datos: buffer, marcadores: [], subrayados: [], progreso: 0, abierto: Date.now(),
  posicion: { capitulo: 0, fraccion: 0 },
  portada: libro.portada ? new Blob([libro.portada.bytes], { type: libro.portada.tipo }) : null
});
async function abrirBuffer(buffer, anterior = null) {
  $("#cargando").hidden = false;
  let cambiado = false;
  try {
    const libro = await abrirEpub(buffer);
    const id = biblioteca.identificador(libro, buffer.byteLength);
    const existente = anterior || (await biblioteca.obtener(id).catch(() => null));
    guardarPosicion(true); // la del libro que hubiera abierto
    cambiado = true;
    registro = existente || nuevoRegistro(id, libro, buffer);
    registro.subrayados ||= [];
    registro.abierto = Date.now();
    mostrarLectura(true);
    lector.aplicar(ajustes);
    await lector.abrir(libro, registro.posicion);
    $("#tituloLibro").textContent = `${libro.titulo} · ${libro.autor}`;
    document.title = `${libro.titulo} · Ready`;
    pintarIndice();
    pintarMarcadores();
    $("#resultados").replaceChildren();
    try { await biblioteca.guardar(registro); } catch { avisar("El libro se ha abierto, pero no cabe en la biblioteca de este navegador.", true); }
    actualizarControles();
    $("#visor").focus();
  } catch (error) {
    if (cambiado) {
      registro = null; // no guardar un libro que no se ha podido abrir
      cerrarLibro();
    }
    console.error(error);
    avisar(error instanceof ErrorLibro ? error.message : `No se ha podido abrir el libro. Detalle técnico: ${error.name}: ${error.message}`, true);
  } finally {
    $("#cargando").hidden = true;
  }
}

async function abrirArchivo(archivo) {
  if (!archivo) return;
  if (!archivo.name.toLowerCase().endsWith(".epub")) {
    return avisar(`«${archivo.name}» no es un EPUB. Elige un archivo que termine en .epub.`, true);
  }
  await abrirBuffer(await archivo.arrayBuffer());
}

/** Uno solo se abre para leer; varios se guardan en la biblioteca sin abrirlos. */
async function recibirArchivos(archivos) {
  if (archivos.length < 2) return abrirArchivo(archivos[0]);
  const cargando = $("#cargando");
  const textoPrevio = cargando.textContent;
  let nuevos = 0, repetidos = 0;
  const fallidos = [];
  cargando.hidden = false;
  for (const [i, archivo] of archivos.entries()) {
    cargando.textContent = `Añadiendo ${i + 1} de ${archivos.length}…`;
    try {
      if (!archivo.name.toLowerCase().endsWith(".epub")) throw new Error("no es un EPUB");
      const buffer = await archivo.arrayBuffer();
      const libro = await abrirEpub(buffer);
      const id = biblioteca.identificador(libro, buffer.byteLength);
      if (await biblioteca.obtener(id)) repetidos += 1;
      else {
        await biblioteca.guardar(nuevoRegistro(id, libro, buffer));
        nuevos += 1;
      }
    } catch (error) {
      console.error(archivo.name, error);
      fallidos.push(archivo.name);
    }
  }
  cargando.hidden = true;
  cargando.textContent = textoPrevio;
  if (!registro) await estante.pintar();
  const partes = [`${nuevos} ${nuevos === 1 ? "libro añadido" : "libros añadidos"}`];
  if (repetidos) partes.push(`${repetidos} ya ${repetidos === 1 ? "estaba" : "estaban"}`);
  if (fallidos.length) partes.push(`No he podido añadir: ${fallidos.join(", ")}`);
  avisar(`${partes.join(". ")}.`, fallidos.length > 0);
}

async function abrirEjemplo() {
  try {
    const respuesta = await fetch("libros/001-guia.epub");
    if (!respuesta.ok) throw new Error(String(respuesta.status));
    await abrirBuffer(await respuesta.arrayBuffer());
  } catch {
    avisar("No se ha encontrado el libro de ejemplo. Abre la aplicación desde un servidor web.", true);
  }
}

function mostrarLectura(si) {
  $("#estante").hidden = si;
  $("#lectura").hidden = !si;
  $("#pie").hidden = !si;
}

function cerrarLibro() {
  ocultarBurbuja();
  seleccionada = null;
  guardarPosicion(true);
  lector.cerrar();
  registro = null;
  cerrarPaneles();
  mostrarLectura(false);
  $("#tituloLibro").textContent = "";
  document.title = "Ready · Lector EPUB";
  actualizarControles();
  estante.pintar();
}

/* ---------- Posición y progreso ---------- */
function tituloDe(capitulo) {
  const entradas = lector.libro?.indice.filter((e) => e.capitulo <= capitulo) || [];
  return entradas.at(-1)?.titulo || `Parte ${capitulo + 1}`;
}

function alCambiarPosicion(estado) {
  if (!registro) return;
  ocultarBurbuja();
  registro.posicion = { capitulo: estado.capitulo, fraccion: estado.fraccion };
  registro.progreso = estado.progreso;
  const porciento = Math.round(estado.progreso * 100);
  const barra = $("#barraProgreso");
  barra.value = String(Math.round(estado.progreso * 1000));
  barra.setAttribute("aria-valuetext", `${porciento} por ciento, ${tituloDe(estado.capitulo)}`);
  $("#donde").textContent = tituloDe(estado.capitulo);
  $("#cuanto").textContent = pref.textoProgreso(estado, ajustes);
  guardarPosicion();
  actualizarControles();
}

function guardarPosicion(ya = false) {
  clearTimeout(guardado);
  const actual = registro;
  if (!actual) return;
  const escribir = () => biblioteca.guardar(actual).catch(() => {});
  if (ya) escribir();
  else guardado = setTimeout(escribir, 600);
}

/* ---------- Índice, marcadores y búsqueda ---------- */
function pintarIndice() {
  $("#indice").replaceChildren(...lector.libro.indice.map((e) => {
    const li = crear("li");
    li.append(boton(e.titulo, async () => { await lector.ir(e.capitulo, 0, { ancla: e.ancla }); cerrarSiEstrecho(); }));
    li.style.paddingLeft = `${e.nivel}rem`;
    return li;
  }));
}

function pintarMarcadores() {
  const paginas = registro?.marcadores || [];
  const subrayados = [...(registro?.subrayados || [])].sort((a, b) => a.capitulo - b.capitulo || a.inicio - b.inicio);
  const fila = (texto, ir, quitar, etiqueta, clase = "") => {
    const li = crear("li", "", { class: `marcador ${clase}` });
    li.append(boton(texto, async () => { await ir(); cerrarSiEstrecho(); }), boton("✕", quitar, { "aria-label": etiqueta }));
    return li;
  };
  $("#marcadores").replaceChildren(...(paginas.length ? paginas.map((m) => fila(`${m.titulo} · ${Math.round(m.progreso * 100)} %`,
    () => lector.ir(m.capitulo, m.fraccion),
    () => { registro.marcadores = registro.marcadores.filter((x) => x !== m); cambioMarcas(); }, `Quitar marcador ${m.titulo}`))
    : [crear("li", "No hay páginas marcadas. Pulsa M para marcar la actual.")]));
  $("#subrayados").replaceChildren(...(subrayados.length ? subrayados.map((s) => fila(`«${s.texto.slice(0, 110)}${s.texto.length > 110 ? "…" : ""}»`,
    () => lector.irASubrayado(s), () => quitarSubrayado(s.id), "Quitar subrayado", s.color))
    : [crear("li", "Selecciona texto para subrayarlo.")]));
}

function cambioMarcas() {
  guardarPosicion(true);
  pintarMarcadores();
  actualizarControles();
}

const paginaMarcada = () => Boolean(registro && lector.libro && registro.marcadores.some((m) => lector.contiene(m)));

/** El botón marca la página y, si ya estaba marcada, la desmarca. */
function marcar() {
  if (paginaMarcada()) {
    registro.marcadores = registro.marcadores.filter((m) => !lector.contiene(m));
    cambioMarcas();
    return avisar("Marcador quitado.");
  }
  const e = lector.estado();
  registro.marcadores.push({ capitulo: e.capitulo, fraccion: e.fraccion, progreso: e.progreso, titulo: tituloDe(e.capitulo) });
  cambioMarcas();
  avisar("Página marcada.");
}

/* ---------- Subrayado ---------- */
let seleccionada = null; // se recuerda porque abrir un menú puede deshacer la selección
let colorSubrayado = "amarillo";

function ocultarBurbuja() {
  $("#burbuja").hidden = true;
}

function alSeleccionar() {
  const actual = registro && lector.libro ? lector.seleccion() : null;
  if (!actual) return;
  seleccionada = actual;
  mostrarBurbuja(window.getSelection().getRangeAt(0).getBoundingClientRect?.(), false);
  actualizarControles();
}
document.addEventListener("selectionchange", alSeleccionar);
$("#visor").addEventListener("pointerdown", () => { seleccionada = null; ocultarBurbuja(); actualizarControles(); });

function mostrarBurbuja(caja, quitar, id = "") {
  const burbuja = $("#burbuja");
  burbuja.hidden = false;
  burbuja.dataset.sub = id;
  for (const b of burbuja.querySelectorAll("[data-color]")) b.hidden = quitar;
  $("#quitarSubrayado").hidden = !quitar;
  burbuja.style.left = `${Math.max(8, Math.min((caja?.left || 0), window.innerWidth - 220))}px`;
  burbuja.style.top = `${Math.max(8, (caja?.top || 0) - 52)}px`;
}

function subrayar(color = colorSubrayado) {
  const nueva = lector.seleccion() || seleccionada;
  if (!nueva || !registro) return avisar("Primero selecciona el texto que quieres subrayar.");
  colorSubrayado = color;
  // Si pisa a otros subrayados, se unen en uno.
  const pisados = registro.subrayados.filter((s) => s.capitulo === nueva.capitulo && s.inicio < nueva.fin && s.fin > nueva.inicio);
  const inicio = Math.min(nueva.inicio, ...pisados.map((s) => s.inicio));
  const fin = Math.max(nueva.fin, ...pisados.map((s) => s.fin));
  registro.subrayados = registro.subrayados.filter((s) => !pisados.includes(s));
  registro.subrayados.push({ id: `s${Date.now().toString(36)}${registro.subrayados.length}`, capitulo: nueva.capitulo, inicio, fin, color,
    texto: lector.capitulos[nueva.capitulo].texto.slice(inicio, fin).trim() });
  seleccionada = null;
  window.getSelection?.().removeAllRanges();
  ocultarBurbuja();
  lector.pintarSubrayados();
  cambioMarcas();
  avisar("Subrayado guardado en Marcadores.");
}

function quitarSubrayado(id) {
  registro.subrayados = registro.subrayados.filter((s) => s.id !== id);
  ocultarBurbuja();
  lector.pintarSubrayados();
  cambioMarcas();
}

for (const b of document.querySelectorAll("#burbuja [data-color]")) b.addEventListener("click", () => subrayar(b.dataset.color));
$("#quitarSubrayado").addEventListener("click", () => quitarSubrayado($("#burbuja").dataset.sub));
// Pulsar la barra o la burbuja no debe deshacer la selección.
for (const zona of [$("#burbuja"), $(".herramientas")]) zona.addEventListener("mousedown", (e) => e.preventDefault());
$("#hoja").addEventListener("click", (e) => {
  const marca = e.target.closest("mark.subrayado");
  if (marca && !lector.seleccion()) mostrarBurbuja(marca.getBoundingClientRect?.(), true, marca.dataset.sub);
});

$("#formBuscar").addEventListener("submit", (e) => {
  e.preventDefault();
  const termino = e.target.elements.termino.value;
  const hallazgos = lector.buscar(termino);
  $("#recuento").textContent = termino.trim().length < 2 ? "Escribe al menos dos letras."
    : hallazgos.length ? `${hallazgos.length} resultados` : `No aparece «${termino}» en este libro.`;
  $("#resultados").replaceChildren(...hallazgos.map((h) => {
    const li = crear("li");
    li.append(boton(`${tituloDe(h.capitulo)}: ${h.fragmento}`, async () => { await lector.irAHallazgo(h); cerrarSiEstrecho(); }));
    return li;
  }));
});

/* ---------- Paneles ---------- */
const PANELES = ["#panelIndice", "#panelMarcadores", "#panelBuscar", "#panelAspecto"];
function cerrarPaneles() {
  for (const p of PANELES) $(p).hidden = true;
  recolocarPronto();
}
function alternarPanel(selector) {
  const abrir = $(selector).hidden;
  cerrarPaneles();
  $(selector).hidden = !abrir;
  if (abrir) $(selector).querySelector("input, select, button:not(.cerrar)")?.focus();
  actualizarControles();
  recolocarPronto();
}
function cerrarSiEstrecho() {
  if (window.innerWidth < 800) cerrarPaneles();
  $("#visor").focus();
}
let recolocacion = 0;
function recolocarPronto() {
  clearTimeout(recolocacion);
  recolocacion = setTimeout(() => lector.libro && lector.recolocar(), 60);
}
for (const b of document.querySelectorAll(".cerrar")) b.addEventListener("click", () => { cerrarPaneles(); actualizarControles(); });

/* ---------- Aspecto ---------- */
function cambiarAjustes(cambios) {
  ajustes = pref.validar({ ...ajustes, ...cambios });
  pref.guardarAjustes(ajustes);
  lector.aplicar(ajustes);
  rellenarAspecto();
  actualizarControles();
}

/** Lista de opciones con muestra visual (color o tipo de letra), plegable como un desplegable. */
function opcionesConMuestra(destino, nombre, entradas, pintarMuestra) {
  $(destino).replaceChildren(...Object.entries(entradas).map(([valor, datos]) => {
    const etiqueta = crear("label", "", { class: "opcion" });
    const entrada = crear("input", "", { type: "radio", name: nombre, value: valor });
    etiqueta.append(entrada, ...pintarMuestra(datos));
    return etiqueta;
  }));
}

function circulo(fondo, tinta) {
  const muestra = crear("span", tinta ? "Aa" : "", { class: "circulo", "aria-hidden": "true" });
  muestra.style.background = fondo || "conic-gradient(#F9E4EA, #FDF3C9, #E1F0E6, #E2EEF6, #ECE6F6, #F9E4EA)";
  if (tinta) muestra.style.color = tinta;
  return muestra;
}

/* Pestañas de la configuración: se recorren con las flechas. */
const PESTANAS = [...document.querySelectorAll("[data-tab]")];
function elegirPestana(nombre) {
  for (const tab of PESTANAS) {
    const activa = tab.dataset.tab === nombre;
    tab.setAttribute("aria-selected", String(activa));
    tab.tabIndex = activa ? 0 : -1;
  }
  for (const panel of document.querySelectorAll("[data-panel]")) panel.hidden = panel.dataset.panel !== nombre;
  $("#muestraLectura").hidden = nombre !== "color" && nombre !== "texto";
}
for (const tab of PESTANAS) {
  tab.addEventListener("click", () => elegirPestana(tab.dataset.tab));
  tab.addEventListener("keydown", (e) => {
    const salto = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!salto) return;
    e.preventDefault();
    e.stopPropagation(); // que no pase también de página
    const otra = PESTANAS[(PESTANAS.indexOf(tab) + salto + PESTANAS.length) % PESTANAS.length];
    elegirPestana(otra.dataset.tab);
    otra.focus();
  });
}

function prepararAspecto() {
  const color = ({ nombre, fondo, tinta }) => [circulo(fondo, tinta), crear("span", nombre)];
  const tono = ({ nombre, fondo }) => [circulo(fondo), crear("span", nombre)];
  opcionesConMuestra("#listaTonos", "tono", pref.TONOS_APP, tono);
  opcionesConMuestra("#listaTonosOscuros", "tonoOscuro", pref.TONOS_APP_OSCUROS, tono);
  opcionesConMuestra("#listaTemas", "tema", pref.TEMAS, color);
  opcionesConMuestra("#listaTemasOscuros", "temaOscuro", pref.TEMAS_OSCUROS, color);
  opcionesConMuestra("#listaFuentes", "fuente", pref.FUENTES, ({ nombre, familia }) => {
    const ejemplo = crear("span", "Aa", { class: "ejemplo", "aria-hidden": "true" });
    ejemplo.style.fontFamily = familia;
    return [ejemplo, crear("span", nombre)];
  });
  elegirPestana("app");
  for (const [clave, tonos] of Object.entries(pref.MUESTRAS)) {
    $(`[data-muestras="${clave}"]`).replaceChildren(...tonos.map((tono) => {
      const b = boton("", () => {
        const oscuro = clave.endsWith("Oscuro");
        const actuales = pref.colores({ ...ajustes, oscuro });
        const parte = clave.startsWith("fondo") ? "fondo" : "tinta";
        const mezcla = { fondo: actuales.fondo, tinta: actuales.tinta, [parte]: tono };
        cambiarAjustes(oscuro ? { temaOscuro: "propio", fondoOscuro: mezcla.fondo, tintaOscuro: mezcla.tinta }
          : { tema: "propio", fondo: mezcla.fondo, tinta: mezcla.tinta });
      }, { class: "tono", "data-tono": tono, "aria-label": `${clave.startsWith("fondo") ? "Fondo" : "Texto"} ${tono}` });
      b.style.background = tono;
      return b;
    }));
  }
  for (const control of document.querySelectorAll("[data-rango]")) {
    const clave = control.dataset.rango;
    const { texto, min, max, paso } = pref.RANGOS[clave];
    const etiqueta = crear("label", texto);
    etiqueta.append(crear("output", "", { "data-salida": clave }),
      crear("input", "", { type: "range", name: clave, min, max, step: paso }));
    control.append(etiqueta);
  }
  $("#perfiles").replaceChildren(...Object.values(pref.PERFILES).map((p) =>
    boton(p.nombre, () => { cambiarAjustes(p.ajustes); avisar(`Aspecto «${p.nombre}» aplicado.`); })));
  const formulario = $("#formAspecto");
  formulario.addEventListener("input", (e) => {
    const campo = e.target;
    if (campo.name) cambiarAjustes({ [campo.name]: campo.type === "checkbox" ? campo.checked : campo.value });
  });
  formulario.addEventListener("submit", (e) => e.preventDefault());
}

function rellenarAspecto() {
  const campos = $("#formAspecto").elements;
  for (const [clave, valor] of Object.entries(ajustes)) {
    const campo = campos.namedItem(clave);
    if (!campo) continue;
    if (campo.type === "checkbox") campo.checked = valor;
    else campo.value = String(valor); // vale para campos y para grupos de opciones
  }
  document.documentElement.dataset.oscuro = ajustes.oscuro ? "si" : "no";
  // Solo se enseñan los colores del modo en el que se está.
  for (const bloque of document.querySelectorAll("[data-modo-color]")) {
    bloque.hidden = (bloque.dataset.modoColor === "oscuro") !== ajustes.oscuro;
  }
  const { fondo, tinta } = pref.colores(ajustes);
  // El color de la aplicación: el resto de tonos se calculan a partir de este en el CSS.
  const tonoApp = ajustes.oscuro ? pref.TONOS_APP_OSCUROS[ajustes.tonoOscuro] : pref.TONOS_APP[ajustes.tono];
  document.documentElement.style.setProperty("--bg", tonoApp.fondo);
  campos.namedItem("formatoTiempo").disabled = !ajustes.verTiempo;
  const muestra = $("#muestraLectura");
  Object.assign(muestra.style, { background: fondo, color: tinta, fontFamily: pref.FUENTES[ajustes.fuente].familia,
    fontSize: `${Math.min(ajustes.tamano, 26)}px`, lineHeight: String(ajustes.interlineado),
    letterSpacing: `${ajustes.letras}em`, wordSpacing: `${ajustes.palabras}em` });
  for (const b of document.querySelectorAll(".tono")) {
    b.setAttribute("aria-pressed", String(b.dataset.tono === fondo || b.dataset.tono === tinta));
  }
  for (const salida of document.querySelectorAll("[data-salida]")) {
    const { unidad } = pref.RANGOS[salida.dataset.salida];
    salida.textContent = `${String(ajustes[salida.dataset.salida]).replace(".", ",")} ${unidad}`;
  }
  const aviso = pref.avisoContraste(fondo, tinta);
  $("#contraste").textContent = aviso.mensaje;
  $("#contraste").dataset.nivel = aviso.nivel;
  $("#regla").hidden = !ajustes.regla;
}

/* ---------- Acciones ---------- */
const hayLibro = () => Boolean(registro);
const tamano = (salto) => cambiarAjustes({ tamano: ajustes.tamano + salto });
const modo = (valor) => cambiarAjustes({ modo: valor });

const acciones = {
  abrir: { texto: "Abrir libros…", atajo: "Ctrl+O", hacer: () => $("#archivo").click() },
  ejemplo: { texto: "Abrir libro de ejemplo", hacer: abrirEjemplo },
  nuevaBiblioteca: { texto: "Nueva biblioteca…", disponible: () => !hayLibro(), visible: () => !hayLibro(), hacer: () => estante.nueva() },
  estante: { texto: "Biblioteca", atajo: "B", disponible: hayLibro, hacer: cerrarLibro },
  exportar: { texto: "Exportar marcadores", disponible: () => Boolean(registro?.marcadores.length || registro?.subrayados?.length), hacer: exportarMarcadores },
  indice: { texto: "Índice", atajo: "I", disponible: hayLibro, marcada: () => !$("#panelIndice").hidden, hacer: () => alternarPanel("#panelIndice") },
  aspecto: { texto: "Configuración…", atajo: "A", marcada: () => !$("#panelAspecto").hidden, hacer: () => alternarPanel("#panelAspecto") },
  paginas: { texto: "Leer por páginas", marcada: () => ajustes.modo === "paginas", hacer: () => modo("paginas") },
  scroll: { texto: "Leer con desplazamiento", marcada: () => ajustes.modo === "scroll", hacer: () => modo("scroll") },
  automatico: { texto: "Desplazamiento automático", atajo: "P", disponible: () => hayLibro() && ajustes.modo === "scroll",
    marcada: () => Boolean(lector.automatico), hacer: () => { lector.alternarAutomatico(); actualizarControles(); } },
  regla: { texto: "Regla de lectura", atajo: "R", marcada: () => ajustes.regla, hacer: () => cambiarAjustes({ regla: !ajustes.regla }) },
  mayor: { texto: "Letra más grande", atajo: "+", hacer: () => tamano(1) },
  menor: { texto: "Letra más pequeña", atajo: "-", hacer: () => tamano(-1) },
  completa: { texto: "Pantalla completa", atajo: "F", disponible: () => Boolean(document.documentElement.requestFullscreen),
    hacer: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()) },
  anterior: { texto: "Página anterior", atajo: "←", disponible: hayLibro, hacer: () => lector.pasar(-1) },
  siguiente: { texto: "Página siguiente", atajo: "→", disponible: hayLibro, hacer: () => lector.pasar(1) },
  capAnterior: { texto: "Capítulo anterior", atajo: "Mayús+←", disponible: hayLibro, hacer: () => lector.ir(lector.capitulo - 1) },
  capSiguiente: { texto: "Capítulo siguiente", atajo: "Mayús+→", disponible: hayLibro, hacer: () => lector.ir(lector.capitulo + 1) },
  inicio: { texto: "Principio del libro", disponible: hayLibro, hacer: () => lector.ir(0) },
  buscar: { texto: "Buscar en el libro", atajo: "Ctrl+F", disponible: hayLibro, marcada: () => !$("#panelBuscar").hidden, hacer: () => alternarPanel("#panelBuscar") },
  marcar: { texto: "Marcar esta página", atajo: "M", disponible: hayLibro, marcada: paginaMarcada, hacer: marcar },
  subrayar: { texto: "Subrayar selección", atajo: "S", disponible: hayLibro, hacer: () => subrayar() },
  oscuro: { texto: "Modo oscuro", atajo: "O", marcada: () => ajustes.oscuro, hacer: () => cambiarAjustes({ oscuro: !ajustes.oscuro }) },
  marcadores: { texto: "Ver marcadores y subrayados", disponible: hayLibro, marcada: () => !$("#panelMarcadores").hidden, hacer: () => alternarPanel("#panelMarcadores") },
  atajos: { texto: "Atajos de teclado", atajo: "?", hacer: mostrarAtajos },
  accesibilidad: { texto: "Accesibilidad", hacer: () => dialogo("Accesibilidad", [
    "Todo se puede hacer con el teclado y el foco siempre se ve.",
    "Los colores de la página muestran su contraste según WCAG 2.2.",
    "Si tu sistema pide menos movimiento, las animaciones se desactivan.",
    "Limitación: no incluye lectura en voz alta; se puede usar el lector de pantalla del sistema."
  ].map((t) => crear("p", t))) },
  acerca: { texto: "Acerca de Ready", hacer: () => dialogo("Ready", [
    crear("p", "Lector de libros EPUB. Tus libros se quedan en este navegador: no se envían a ningún servidor."),
    crear("p", "Proyecto de Fabiana Sotillo · Desarrollo de interfaces.")]) }
};

// Estas opciones solo aparecen con un libro abierto.
for (const nombre of ["estante", "exportar", "indice", "paginas", "scroll", "automatico", "regla", "mayor", "menor",
  "anterior", "siguiente", "capAnterior", "capSiguiente", "inicio", "buscar", "marcar", "marcadores", "subrayar"]) {
  acciones[nombre].visible = hayLibro;
}

const menus = new Menus($("#menus"), [
  { titulo: "Archivo", opciones: ["abrir", "ejemplo", "nuevaBiblioteca", "-", "exportar", "estante", "-", "aspecto"] },
  { titulo: "Ver", opciones: ["indice", "-", "paginas", "scroll", "automatico", "-", "mayor", "menor", "regla", "-", "oscuro", "completa"] },
  { titulo: "Ir", opciones: ["anterior", "siguiente", "-", "capAnterior", "capSiguiente", "inicio", "-", "buscar"] },
  { titulo: "Marcadores", opciones: ["marcar", "subrayar", "-", "marcadores"] },
  { titulo: "Ayuda", opciones: ["atajos", "accesibilidad", "acerca"] }
], acciones);

function ejecutar(nombre) {
  const accion = acciones[nombre];
  if (accion && (!accion.disponible || accion.disponible())) accion.hacer();
}

function actualizarControles() {
  for (const b of document.querySelectorAll("[data-hacer]")) {
    const accion = acciones[b.dataset.hacer];
    b.disabled = accion.disponible ? !accion.disponible() : false;
    b.hidden = Boolean(accion.visible && !accion.visible()) && !b.classList.contains("pasar");
    b.title = accion.atajo ? `${accion.texto} (${accion.atajo})` : accion.texto;
    if (accion.marcada) b.setAttribute("aria-pressed", String(accion.marcada()));
  }
  for (const raya of document.querySelectorAll(".herramientas .raya")) raya.hidden = !hayLibro();
  menus.actualizar();
}
for (const b of document.querySelectorAll("[data-hacer]")) b.addEventListener("click", () => ejecutar(b.dataset.hacer));

function mostrarAtajos() {
  const tabla = crear("table");
  for (const { texto, atajo } of Object.values(acciones).filter((a) => a.atajo)) {
    const fila = crear("tr");
    fila.append(crear("th", atajo), crear("td", texto));
    tabla.append(fila);
  }
  dialogo("Atajos de teclado", [tabla]);
}

function exportarMarcadores() {
  const lineas = ["Páginas marcadas", ...registro.marcadores.map((m) => `- ${m.titulo} (${Math.round(m.progreso * 100)} %)`),
    "", "Subrayados", ...registro.subrayados.map((s) => `- ${tituloDe(s.capitulo)}: «${s.texto}»`)];
  const archivo = new Blob([`Marcadores de ${registro.titulo}\n\n${lineas.join("\n")}\n`], { type: "text/plain" });
  const enlace = crear("a", "", { href: URL.createObjectURL(archivo), download: "marcadores.txt" });
  enlace.click();
  URL.revokeObjectURL(enlace.href);
  avisar("Marcadores descargados.");
}

// El nombre de la aplicación lleva al inicio: la biblioteca.
$("#inicioApp").addEventListener("click", () => {
  if (registro) cerrarLibro();
  else cerrarPaneles();
  actualizarControles();
});

/* ---------- Teclado, ratón y gestos ---------- */
const TECLAS = { b: "estante", i: "indice", a: "aspecto", m: "marcar", f: "completa", r: "regla", p: "automatico",
  "+": "mayor", "-": "menor", "?": "atajos",
  s: "subrayar", o: "oscuro" };

document.addEventListener("keydown", (e) => {
  if (e.defaultPrevented || document.querySelector("dialog[open]")) return;
  if (e.ctrlKey || e.metaKey) {
    const nombre = { o: "abrir", f: "buscar" }[e.key.toLowerCase()];
    if (nombre && (nombre === "abrir" || hayLibro())) { e.preventDefault(); ejecutar(nombre); }
    return;
  }
  if (e.altKey) return;
  if (e.key === "Escape") { cerrarPaneles(); actualizarControles(); return; }
  if (e.target.closest?.("input, select, textarea, [role=menubar], [role=menu]")) return;
  let nombre = TECLAS[e.key.toLowerCase()];
  if (e.key === "ArrowRight" || e.key === "PageDown") nombre = e.shiftKey ? "capSiguiente" : "siguiente";
  if (e.key === "ArrowLeft" || e.key === "PageUp") nombre = e.shiftKey ? "capAnterior" : "anterior";
  if (e.key === " " && !e.target.closest?.("button, a")) nombre = e.shiftKey ? "anterior" : "siguiente";
  if (nombre) { e.preventDefault(); ejecutar(nombre); }
});

let pulsado = null;
$("#visor").addEventListener("pointerdown", (e) => { pulsado = { x: e.clientX, y: e.clientY, boton: e.button, tipo: e.pointerType }; });
$("#visor").addEventListener("pointerup", (e) => {
  // Solo con el dedo o el lápiz: con el ratón, arrastrar sirve para seleccionar texto.
  if (!pulsado || pulsado.boton !== 0 || pulsado.tipo === "mouse") return;
  const dx = e.clientX - pulsado.x;
  const dy = e.clientY - pulsado.y;
  pulsado = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) ejecutar(dx < 0 ? "siguiente" : "anterior");
});
$("#hoja").addEventListener("click", (e) => {
  const enlace = e.target.closest("a[data-ruta]");
  if (!enlace) return;
  e.preventDefault();
  const capitulo = lector.libro.capitulos.findIndex((c) => c.ruta === enlace.dataset.ruta);
  if (capitulo >= 0) lector.ir(capitulo, 0, { ancla: enlace.dataset.ancla });
});
$("#visor").addEventListener("contextmenu", (e) => {
  if (String(window.getSelection?.() || "")) return; // con texto seleccionado, el menú del navegador
  e.preventDefault();
  menus.abrirContextual(["marcar", "subrayar", "buscar", "indice", "-", "mayor", "menor", "regla", "aspecto"], e.clientX, e.clientY);
});
$("#escritorio").addEventListener("pointermove", (e) => {
  if (ajustes.regla) $("#regla").style.top = `${e.clientY - $("#escritorio").getBoundingClientRect().top}px`;
});

const barra = $("#barraProgreso");
barra.addEventListener("input", () => {
  const { capitulo } = posicionEnBarra();
  $("#donde").textContent = `Ir a: ${tituloDe(capitulo)}`;
  $("#cuanto").textContent = `${Math.round(barra.value / 10)} %`;
});
barra.addEventListener("change", () => {
  const { capitulo, fraccion } = posicionEnBarra();
  lector.ir(capitulo, fraccion);
});
function posicionEnBarra() {
  return lector.posicion(barra.value / 1000);
}

$("#archivo").addEventListener("change", (e) => { recibirArchivos([...e.target.files]); e.target.value = ""; });
document.addEventListener("dragover", (e) => e.preventDefault());
document.addEventListener("drop", (e) => { e.preventDefault(); recibirArchivos([...(e.dataTransfer?.files || [])]); });
window.addEventListener("resize", recolocarPronto);
window.addEventListener("pagehide", () => guardarPosicion(true));
document.fonts?.ready.then(recolocarPronto);

/* ---------- Arranque ---------- */
prepararAspecto();
rellenarAspecto();
lector.aplicar(ajustes);
actualizarControles();
estante.pintar();
