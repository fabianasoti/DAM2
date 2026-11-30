/** Une los componentes con los datos: cada evento de un componente tiene aquí su acción. */
import "../componentes/index.js";
import { claveDia, desdeClave, formatearReloj, COLUMNAS } from "../componentes/index.js";
import * as datos from "./001-datos.js";
import { $, crear, avisar, confirmar } from "./002-comun.js";
import { iniciarAgenda } from "./003-agenda.js";
import { iniciarApuntes } from "./004-apuntes.js";
import { iniciarAjustes } from "./007-ajustes.js";

const app = {
  estado: datos.cargar(),
  guardar() {
    if (!datos.guardar(this.estado)) avisar("No se han podido guardar los cambios en este navegador.");
  },
  /** Algo ha cambiado: revisar logros, guardar y repintar. */
  cambio() {
    for (const logro of datos.revisarLogros(this.estado)) avisar(`Logro conseguido: ${logro.nombre}`);
    this.guardar();
    pintar();
  }
};

const agenda = iniciarAgenda(app);
const apuntes = iniciarApuntes(app);
const ajustes = iniciarAjustes(app);
const temporizador = $("#temporizador");
const kanban = $("#kanban");

/* ---------- Entrada ---------- */
$("#formEntrar").addEventListener("submit", (e) => {
  e.preventDefault();
  app.estado.perfil.nombre = e.target.elements.nombre.value.trim() || "Estudiante";
  entrar();
});

function entrar() {
  datos.registrarAcceso(app.estado);
  try { sessionStorage.setItem("matilda.dentro", "si"); } catch { /* sin sesión: se pedirá entrar otra vez */ }
  $("#bienvenida").hidden = true;
  $("#aplicacion").hidden = false;
  app.cambio();
}

$("#salir").addEventListener("click", () => {
  temporizador.pausar();
  sessionStorage.removeItem("matilda.dentro");
  location.reload();
});

/* ---------- Navegación ---------- */
function mostrar(vista) {
  for (const seccion of document.querySelectorAll("[data-vista]")) seccion.hidden = seccion.dataset.vista !== vista;
  for (const boton of document.querySelectorAll("[data-ir]")) {
    if (boton.dataset.ir === vista) boton.setAttribute("aria-current", "page");
    else boton.removeAttribute("aria-current");
  }
  abrirRapido(false);
  if (vista === "apuntes") apuntes.cerrar();
}
for (const boton of document.querySelectorAll("[data-ir]")) boton.addEventListener("click", () => mostrar(boton.dataset.ir));

/* ---------- Botón «+» de acciones rápidas ---------- */
function abrirRapido(si) {
  $("#botonRapido").setAttribute("aria-expanded", String(si));
  $("#menuRapido").hidden = !si;
}
$("#botonRapido").addEventListener("click", () => {
  const abrir = $("#menuRapido").hidden;
  abrirRapido(abrir);
  if (abrir) $("#formRapido").elements.titulo.focus();
});
document.addEventListener("click", (e) => { if (!$("#rapido").contains(e.target)) abrirRapido(false); });
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || $("#menuRapido").hidden) return;
  abrirRapido(false);
  $("#botonRapido").focus();
});
// La tarea se crea sin salir de la pantalla en la que se está.
$("#formRapido").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target.elements;
  const tarea = kanban.anadir({ titulo: f.titulo.value, materia: f.materia.value, limite: f.limite.value });
  if (!tarea) return avisar("Escribe un título para la tarea.");
  e.target.reset();
  abrirRapido(false);
  $("#botonRapido").focus();
  avisar(`Tarea añadida: ${tarea.titulo}`);
});
$("#libretaRapida").addEventListener("click", () => {
  mostrar("apuntes");
  apuntes.nuevaLibreta();
});

/* ---------- Buscador y filtros de tareas ---------- */
function filtrarTareas() {
  const criterio = { texto: $("#buscador").value, area: $("#filtroArea").value, plazo: $("#filtroPlazo").value };
  const activo = Boolean(criterio.texto.trim() || criterio.area || criterio.plazo);
  kanban.filtro = activo ? (t) => datos.coincideTarea(t, criterio) : null;
  $("#limpiarFiltros").hidden = !activo;
  const tareas = activo ? app.estado.tareas.filter((t) => datos.coincideTarea(t, criterio)).length : 0;
  // Las citas de la agenda solo se buscan por texto.
  const texto = datos.simplificar(criterio.texto.trim());
  const citas = texto ? app.estado.eventos.filter((e) => datos.simplificar(e.titulo).includes(texto)) : [];
  $("#recuentoBusqueda").textContent = activo ? `${tareas} ${tareas === 1 ? "tarea" : "tareas"}${texto ? ` y ${citas.length} en la agenda` : ""}` : "";
  $("#citasEncontradas").replaceChildren(...citas.map((c) => crear("li", {}, `Agenda: ${c.titulo}`, crear("small", {}, `${c.fecha} ${c.hora}`.trim()))));
}
$("#buscador").addEventListener("input", filtrarTareas);
$("#filtroArea").addEventListener("change", filtrarTareas);
$("#filtroPlazo").addEventListener("change", filtrarTareas);
$("#limpiarFiltros").addEventListener("click", () => {
  $("#buscador").value = $("#filtroArea").value = $("#filtroPlazo").value = "";
  filtrarTareas();
});

/* ---------- Tareas (mt-kanban) ---------- */
kanban.addEventListener("mt-cambio", (e) => {
  app.estado.tareas = e.detail.tareas;
  datos.revisarPlazos(app.estado);
  app.cambio();
});
kanban.addEventListener("mt-completada", (e) => {
  datos.anotarPlazo(app.estado, e.detail.tarea, e.detail.enPlazo);
  avisar(e.detail.enPlazo ? "Tarea terminada. ¡Bien hecho!" : "Tarea terminada, fuera de plazo.");
  app.cambio();
});
kanban.addEventListener("mt-antes-eliminar", (e) => {
  e.preventDefault();
  confirmar(`¿Eliminar la tarea «${e.detail.tarea.titulo}»?`).then((si) => { if (si) kanban.eliminar(e.detail.tarea.id); });
});

let editando = "";
function editarTarea(tarea) {
  const f = $("#formTarea").elements;
  editando = tarea.id;
  f.titulo.value = tarea.titulo;
  f.materia.value = tarea.materia;
  f.limite.value = tarea.limite;
  $("#guardarTarea").textContent = "Guardar cambios";
  f.titulo.focus();
}
kanban.addEventListener("mt-editar", (e) => editarTarea(e.detail.tarea));

/* ---------- Detalle de una tarea ---------- */
function verTarea(id) {
  const tarea = app.estado.tareas.find((t) => t.id === id);
  if (!tarea) return;
  const sesiones = app.estado.sesiones.filter((s) => s.tarea === id);
  const dedicado = sesiones.reduce((total, s) => total + s.segundos, 0);
  const fecha = (clave) => desdeClave(clave).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  const plazo = !tarea.limite ? "Sin fecha" : `${fecha(tarea.limite)}${tarea.limite < claveDia() ? " (vencida)" : ""}`;

  const dialogo = crear("dialog", { class: "detalle" });
  const cerrar = () => dialogo.remove();
  const accion = (texto, hacer, clase = "") => crear("button", { type: "button", class: clase, onclick: () => { cerrar(); hacer?.(); } }, texto);
  const datosTarea = [["Estado", COLUMNAS[tarea.estado]], ["Área", tarea.materia || "Sin área"], ["Fecha límite", plazo],
    ["Tiempo dedicado", dedicado ? `${datos.duracionLegible(dedicado)} en ${sesiones.length} ${sesiones.length === 1 ? "bloque" : "bloques"}` : "Todavía ninguno"]];
  dialogo.append(crear("h2", {}, tarea.titulo),
    crear("dl", {}, ...datosTarea.flatMap(([nombre, valor]) => [crear("dt", {}, nombre), crear("dd", {}, valor)])),
    crear("div", { class: "fila" },
      accion("Concentrarme en esta tarea", () => {
        mostrar("temporizador");
        $("#tareaEstudio").value = id;
        $("#tareaEstudio").dispatchEvent(new Event("change"));
      }, "principal"),
      accion("Marcar como hecha", () => kanban.mover(id, "hecho")),
      accion("Editar", () => { mostrar("tareas"); editarTarea(tarea); }),
      accion("Cerrar")));
  dialogo.addEventListener("cancel", cerrar);
  document.body.append(dialogo);
  if (dialogo.showModal) dialogo.showModal();
  else dialogo.setAttribute("open", "");
}
$("#formTarea").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target.elements;
  const nueva = { titulo: f.titulo.value.trim(), materia: f.materia.value, limite: f.limite.value };
  if (!nueva.titulo) return avisar("Escribe un título para la tarea.");
  if (editando) {
    kanban.tareas = kanban.tareas.map((t) => (t.id === editando ? { ...t, ...nueva } : t));
    app.estado.tareas = kanban.tareas;
    app.cambio();
  } else {
    kanban.anadir(nueva);
  }
  editando = "";
  $("#guardarTarea").textContent = "Añadir tarea";
  e.target.reset();
});

/* ---------- Temporizador (mt-temporizador) ---------- */
temporizador.addEventListener("mt-fase", (e) => {
  const { fase, segundos, siguiente } = e.detail;
  let guardado = false;
  if (fase === "trabajo") {
    guardado = datos.registrarSesion(app.estado, { segundos, materia: $("#materiaEstudio").value,
      tarea: $("#tareaEstudio").value, metodo: temporizador.metodo });
  }
  avisar(siguiente === "trabajo" ? "Descanso terminado. Cuando quieras, seguimos." : "Toca descansar.");
  if (fase === "trabajo" && !guardado) avisar("Menos de un minuto: este bloque no se apunta.");
  if (guardado) avisar("Bloque guardado.");
  pitido();
  app.cambio();
  mini();
});
temporizador.addEventListener("mt-metodo", () => {
  const atributos = {};
  for (const a of ["metodo", "trabajo", "descanso", "descanso-largo", "ciclos"]) {
    if (temporizador.hasAttribute(a)) atributos[a] = temporizador.getAttribute(a);
  }
  app.estado.ajustes.temporizador = atributos;
  app.guardar();
});
for (const evento of ["mt-tick", "mt-inicio", "mt-pausa"]) temporizador.addEventListener(evento, mini);

function mini() {
  const boton = $("#miniReloj");
  boton.hidden = !temporizador.enMarcha;
  boton.textContent = `En marcha · ${formatearReloj(temporizador.segundos)}`;
  document.title = temporizador.enMarcha ? `${formatearReloj(temporizador.segundos)} · Matilda` : "Matilda · Kit de estudio";
}

function pitido() {
  const Audio = window.AudioContext;
  if (!Audio) return;
  const audio = new Audio();
  const tono = audio.createOscillator();
  const volumen = audio.createGain();
  volumen.gain.value = 0.08;
  tono.connect(volumen).connect(audio.destination);
  tono.frequency.value = 660;
  tono.start();
  tono.stop(audio.currentTime + 0.4);
  tono.onended = () => audio.close();
}

// Al elegir una tarea se marca también su área.
$("#tareaEstudio").addEventListener("change", (e) => {
  const tarea = app.estado.tareas.find((t) => t.id === e.target.value);
  const materia = app.estado.materias.find((m) => m.nombre === tarea?.materia);
  if (materia) $("#materiaEstudio").value = materia.id;
});

/* ---------- Tiempo con la app a la vista ---------- */
let ultimaMarca = Date.now();
export function contarTiempo(ahora = Date.now()) {
  const segundos = Math.round((ahora - ultimaMarca) / 1000);
  ultimaMarca = ahora;
  // Un salto grande significa que el equipo estaba suspendido: no se cuenta.
  if (document.visibilityState === "hidden" || $("#aplicacion").hidden || segundos > 40) return;
  datos.sumarTiempo(app.estado, segundos);
  app.guardar();
  pintarTiempo();
}
setInterval(contarTiempo, 15000);
document.addEventListener("visibilitychange", () => { ultimaMarca = Date.now(); });

/* ---------- Apariencia ---------- */
function aplicarAjustes() {
  const a = app.estado.ajustes;
  const raiz = document.documentElement;
  raiz.dataset.paleta = a.paleta;
  raiz.dataset.oscuro = a.oscuro ? "si" : "no";
  raiz.style.fontSize = `${a.letra}px`;
  $("#tarjetaRachas").hidden = !a.mostrarRachas;
  $("#tarjetaLogros").hidden = !a.mostrarLogros;
}

$("#inicioApp").addEventListener("click", () => mostrar("hoy"));
$("#miniReloj").addEventListener("click", () => mostrar("temporizador"));

/* ---------- Pintado ---------- */
function opciones(selector, lista, vacio) {
  const campo = $(selector);
  const anterior = campo.value;
  const nuevas = lista.map(([valor, texto]) => crear("option", { value: valor }, texto));
  if (vacio) nuevas.unshift(crear("option", { value: "" }, vacio));
  campo.replaceChildren(...nuevas);
  if (nuevas.some((o) => o.value === anterior)) campo.value = anterior;
}

function pintarTiempo() {
  const r = datos.resumen(app.estado);
  $("#tiempoHoy").textContent = datos.duracionLegible(r.appHoy);
  $("#tiempoTotal").textContent = datos.duracionLegible(r.appTotal);
  $("#estudioHoy").textContent = datos.duracionLegible(r.estudioHoy);
  $("#estudioTotal").textContent = datos.duracionLegible(r.estudioTotal);

  const hoy = claveDia();
  const dias = [];
  for (let i = 13; i >= 0; i -= 1) {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - i);
    dias.push([claveDia(fecha), fecha.getDate()]);
  }
  const minutos = dias.map(([dia]) => Math.round((app.estado.tiempo[dia] || 0) / 60));
  const tope = Math.max(1, ...minutos);
  $("#grafica").replaceChildren(...dias.map(([dia, numero], i) => crear("div", { title: `${dia}: ${minutos[i]} min` },
    crear("span", {}, minutos[i] ? String(minutos[i]) : ""),
    crear("span", { class: "barra", style: `height:${(minutos[i] / tope) * 75}%` }),
    crear("span", {}, dia === hoy ? "hoy" : String(numero)))));

  const porMateria = app.estado.materias.map((m) => [m.nombre,
    app.estado.sesiones.filter((s) => s.materia === m.id).reduce((t, s) => t + s.segundos, 0)]).filter(([, s]) => s > 0);
  $("#porMateria").replaceChildren(...(porMateria.length
    ? porMateria.map(([nombre, s]) => crear("li", {}, nombre, crear("strong", {}, datos.duracionLegible(s))))
    : [crear("li", { class: "vacio" }, "Todavía no has terminado ningún bloque de concentración.")]));

  const ultimas = app.estado.sesiones.slice(-10).reverse();
  $("#historial").replaceChildren(...(ultimas.length ? ultimas.map((s) => {
    const area = app.estado.materias.find((m) => m.id === s.materia)?.nombre || "Sin área";
    const tarea = app.estado.tareas.find((t) => t.id === s.tarea)?.titulo;
    return crear("li", {}, crear("span", {}, `${tarea || area}`, crear("small", {}, ` ${tarea ? `${area} · ` : ""}${s.dia}`)),
      crear("strong", {}, datos.duracionLegible(s.segundos)));
  }) : [crear("li", { class: "vacio" }, "Aquí aparecerá lo que vayas haciendo.")]));
}

function pintar() {
  const r = datos.resumen(app.estado);
  const a = app.estado.ajustes;
  aplicarAjustes();
  ajustes.pintar();

  $("#saludo").textContent = `Hola, ${app.estado.perfil.nombre}`;
  const anilloTareas = $("#anilloTareas");
  anilloTareas.maximo = a.metaTareas;
  anilloTareas.valor = r.hechasHoy;
  const anilloEstudio = $("#anilloEstudio");
  anilloEstudio.maximo = a.metaMinutos;
  anilloEstudio.valor = Math.floor(r.estudioHoy / 60);

  $("#rachaAccesos").dias = app.estado.accesos;
  $("#rachaEntregas").dias = Object.values(app.estado.plazos).filter((p) => p.enPlazo).map((p) => p.dia);
  $("#plazosSeguidos").textContent = `${r.plazos.actual} entregas en plazo seguidas · mejor: ${r.plazos.mejor}`;

  const proximas = app.estado.tareas.filter((t) => t.estado !== "hecho")
    .sort((x, y) => (x.limite || "9999").localeCompare(y.limite || "9999")).slice(0, 5);
  $("#proximas").replaceChildren(...(proximas.length
    ? proximas.map((t) => crear("li", { class: "abrible" }, crear("button", { type: "button", "aria-label": `Ver detalles de ${t.titulo}`, onclick: () => verTarea(t.id) },
      crear("span", {}, t.titulo), crear("small", {}, t.limite ? (t.limite < claveDia() ? "vencida" : t.limite) : "sin fecha"))))
    : [crear("li", { class: "vacio" }, "No tienes tareas pendientes.")]));

  const valores = datos.resumen(app.estado);
  const insignias = datos.LOGROS.map((l) => {
    const insignia = crear("mt-insignia", { nombre: l.nombre, descripcion: l.descripcion, simbolo: l.simbolo,
      meta: l.meta, progreso: Math.min(l.meta, l.valor(valores)) });
    if (app.estado.logros[l.id]) insignia.setAttribute("conseguida", "");
    return insignia;
  });
  $("#todasInsignias").replaceChildren(...insignias);
  const ultimas = insignias.filter((i) => i.hasAttribute("conseguida")).slice(-3).map((i) => i.cloneNode());
  $("#ultimasInsignias").replaceChildren(...(ultimas.length ? ultimas : [crear("p", { class: "vacio" }, "Tu primer logro te espera.")]));

  if (JSON.stringify(kanban.tareas) !== JSON.stringify(app.estado.tareas)) kanban.tareas = app.estado.tareas;
  opciones("#formTarea [name=materia]", app.estado.materias.map((m) => [m.nombre, m.nombre]), "Sin área");
  opciones("#formRapido [name=materia]", app.estado.materias.map((m) => [m.nombre, m.nombre]), "Sin área");
  opciones("#filtroArea", app.estado.materias.map((m) => [m.nombre, m.nombre]), "Todas las áreas");
  opciones("#materiaEstudio", app.estado.materias.map((m) => [m.id, m.nombre]));
  opciones("#tareaEstudio", app.estado.tareas.filter((t) => t.estado !== "hecho").map((t) => [t.id, t.titulo]), "Ninguna en concreto");
  kanban.etiquetas = Object.fromEntries(Object.entries(datos.tiempoPorTarea(app.estado))
    .map(([id, s]) => [id, `${datos.duracionLegible(s)} dedicados`]));
  filtrarTareas();

  agenda.pintar();
  apuntes.pintar();
  pintarTiempo();
}

/* ---------- Arranque ---------- */
for (const [atributo, valor] of Object.entries(app.estado.ajustes.temporizador || {})) temporizador.setAttribute(atributo, valor);
kanban.tareas = app.estado.tareas;
aplicarAjustes();
$("#formEntrar").elements.nombre.value = app.estado.perfil.nombre;
mostrar("hoy");
if (app.estado.perfil.nombre && sessionStorage.getItem("matilda.dentro")) entrar();

// Aviso si se cierra la pestaña con un bloque en marcha.
window.addEventListener("beforeunload", (e) => { if (temporizador.enMarcha) e.preventDefault(); });
