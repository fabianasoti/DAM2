/**
 * Tutoriales interactivos: una visita guiada que ilumina cada parte de la aplicación,
 * explica para qué sirve y pasa a la siguiente pantalla cuando hace falta.
 */
import { $, crear } from "./002-comun.js";

/**
 * Un paso del tutorial.
 * @typedef {object} Paso
 * @property {string} [vista] Pantalla que debe estar visible.
 * @property {string} selector Elemento que se ilumina.
 * @property {string} titulo
 * @property {string} texto
 */

/** @type {Object<string, {titulo: string, pasos: Paso[]}>} */
export const TUTORIALES = {
  inicio: {
    titulo: "Primeros pasos",
    pasos: [
      { vista: "hoy", selector: "#botonRapido", titulo: "Apunta algo en un segundo", texto: "Este botón añade una tarea desde cualquier pantalla, sin perder lo que estabas haciendo." },
      { vista: "hoy", selector: '.pestanas [data-ir="tareas"]', titulo: "Tus planes", texto: "Aquí están las tareas, que puedes mover de «Por hacer» a «Hecho», y la agenda con tus citas." },
      { vista: "hoy", selector: '.pestanas [data-ir="temporizador"]', titulo: "Un rato de enfoque", texto: "Elige el método que más te convenga y deja que Matilda cuente el tiempo. Cada bloque queda guardado." },
      { vista: "hoy", selector: '.pestanas [data-ir="apuntes"]', titulo: "Tu biblioteca", texto: "Cada libro es una libreta de apuntes, ordenada por áreas." },
      { vista: "hoy", selector: '.pestanas [data-ir="informes"]', titulo: "Tus informes", texto: "Resume lo que has hecho y llévatelo a PDF, Excel, CSV o HTML." },
      { vista: "hoy", selector: "#botonAyuda", titulo: "Ayuda siempre a mano", texto: "Este botón (o la tecla F1) abre la ayuda de la pantalla en la que estés." }
    ]
  },
  informe: {
    titulo: "Tu primer informe",
    pasos: [
      { vista: "informes", selector: "#informeTipo", titulo: "Elige el informe", texto: "Hay cuatro. El completo reúne los otros tres en un solo documento." },
      { vista: "informes", selector: "#informeFiltros", titulo: "Decide qué datos salen", texto: "Puedes acotar por fechas y por área. Si no pones nada, salen todos los datos." },
      { vista: "informes", selector: "#informeIdioma", titulo: "Español o inglés", texto: "Cambia el idioma de los títulos, las columnas y las fechas." },
      { vista: "informes", selector: "#generarInforme", titulo: "Generar", texto: "Pulsa este botón y el informe aparece debajo, con sus totales y su gráfico." },
      { vista: "informes", selector: ".informe-salidas", titulo: "Llévatelo", texto: "Imprímelo o descárgalo en PDF, Excel, CSV o HTML. Si no hay datos, estos botones se desactivan." }
    ]
  }
};

/**
 * @param {object} opciones
 * @param {function(string): void} opciones.mostrar Cambia de pantalla.
 * @returns {{empezar: function(string): void, salir: function(): void}} Control del tutorial.
 */
export function iniciarTutorial({ mostrar }) {
  let caja = null;
  let enCurso = null;           // { pasos, indice }

  const visible = (nodo) => nodo && nodo.getClientRects().length > 0;

  function limpiar() {
    caja?.remove();
    caja = null;
    document.removeEventListener("keydown", teclas, true);
    window.removeEventListener("resize", recolocar);
  }

  function salir() {
    limpiar();
    enCurso = null;
  }

  function teclas(e) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); salir(); }
  }

  function recolocar() {
    if (enCurso) mostrarPaso(enCurso.indice, 0);
  }

  function mostrarPaso(indice, sentido = 1) {
    const { pasos } = enCurso;
    if (indice < 0 || indice >= pasos.length) return salir();
    const paso = pasos[indice];
    if (paso.vista) mostrar(paso.vista);
    const objetivo = $(paso.selector);
    // Si ese elemento no está a la vista, se salta al siguiente paso.
    if (!visible(objetivo)) return mostrarPaso(indice + (sentido || 1), sentido || 1);
    enCurso.indice = indice;
    objetivo.scrollIntoView?.({ block: "center", behavior: "auto" });
    const r = objetivo.getBoundingClientRect();

    limpiar();
    document.addEventListener("keydown", teclas, true);
    window.addEventListener("resize", recolocar);
    const foco = crear("div", { class: "tutorial-foco", "aria-hidden": "true" });
    Object.assign(foco.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
    const tarjeta = crear("div", { class: "tutorial-tarjeta", role: "dialog", "aria-labelledby": "tutorialTitulo", "aria-describedby": "tutorialTexto" },
      crear("p", { class: "tutorial-paso" }, `Paso ${indice + 1} de ${pasos.length}`),
      crear("h2", { id: "tutorialTitulo", tabindex: "-1" }, paso.titulo),
      crear("p", { id: "tutorialTexto" }, paso.texto),
      crear("div", { class: "fila" },
        crear("button", { type: "button", onclick: () => mostrarPaso(indice - 1, -1), ...(indice === 0 ? { disabled: "" } : {}) }, "Anterior"),
        crear("button", { type: "button", class: "principal", onclick: () => mostrarPaso(indice + 1, 1) }, indice === pasos.length - 1 ? "Terminar" : "Siguiente"),
        crear("button", { type: "button", onclick: salir }, "Salir")));
    caja = crear("div", { class: "tutorial" }, foco, tarjeta);
    document.body.append(caja);
    // La tarjeta va debajo del elemento si cabe; si no, encima.
    const alto = tarjeta.offsetHeight;
    const debajo = r.bottom + 14 + alto < window.innerHeight;
    tarjeta.style.top = `${debajo ? r.bottom + 14 : Math.max(8, r.top - 14 - alto)}px`;
    tarjeta.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - tarjeta.offsetWidth - 8))}px`;
    $("#tutorialTitulo").focus();
  }

  function empezar(id) {
    const tutorial = TUTORIALES[id];
    if (!tutorial) return;
    salir();
    enCurso = { pasos: tutorial.pasos, indice: 0 };
    mostrarPaso(0, 1);
  }

  return { empezar, salir };
}
