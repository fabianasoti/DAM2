/**
 * Ayuda sensible al contexto.
 *  - Botón «?» y tecla F1: abren la ayuda de la pantalla en la que estás (y del campo enfocado, si lo hay).
 *  - Cualquier elemento con data-ayuda="clave" recibe un pequeño «?» con su explicación.
 * El texto sale de ayuda/contextual.json, que se genera desde los mismos archivos Markdown que el manual.
 */
import { $, crear } from "./002-comun.js";

const RUTA = "ayuda/contextual.json";

/**
 * @param {object} opciones
 * @param {function(): string} opciones.vistaActual Devuelve la pantalla visible (por ejemplo "informes").
 * @param {function(string): void} opciones.empezarTutorial Lanza un tutorial interactivo.
 * @returns {{abrir: Function, cerrar: Function, decorar: Function}} Control de la ayuda.
 */
export function iniciarAyuda({ vistaActual, empezarTutorial }) {
  let contenido = null;         // el JSON, una vez cargado
  let anterior = null;          // quién tenía el foco antes de abrir

  async function cargar() {
    if (contenido) return contenido;
    try {
      const respuesta = await fetch(RUTA);
      if (!respuesta.ok) throw new Error(String(respuesta.status));
      contenido = await respuesta.json();
    } catch {
      contenido = { pantallas: {}, campos: {}, tutoriales: [], sinAyuda: true };
    }
    return contenido;
  }

  /* ---------- Ayuda de un campo ---------- */
  function decorar(raiz = document) {
    for (const elemento of raiz.querySelectorAll("[data-ayuda]:not([data-ayuda-lista])")) {
      elemento.dataset.ayudaLista = "si";
      const clave = elemento.dataset.ayuda;
      const identificador = `ayuda-${clave}`;
      const boton = crear("button", { type: "button", class: "ayuda-campo", "aria-expanded": "false", "aria-controls": identificador,
        "aria-label": "Qué es esto", title: "Qué es esto" }, "?");
      const nota = crear("span", { id: identificador, class: "ayuda-texto", role: "note", hidden: "" });
      boton.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const abierto = boton.getAttribute("aria-expanded") === "true";
        if (!abierto) {
          const datos = await cargar();
          const campo = datos.campos[clave];
          nota.textContent = campo ? campo.texto : "Todavía no hay ayuda escrita para este campo.";
        }
        boton.setAttribute("aria-expanded", String(!abierto));
        nota.hidden = abierto;
      });
      // En una etiqueta, el «?» va pegado a su texto (antes del campo); en otro elemento, al final. La nota, debajo.
      const rotulo = [...elemento.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
      if (elemento.tagName === "LABEL" && rotulo) {
        const envoltorio = crear("span", { class: "rotulo" });
        rotulo.replaceWith(envoltorio);
        envoltorio.append(rotulo, boton);
      } else {
        elemento.append(boton);
      }
      elemento.append(nota);
    }
  }

  /* ---------- Panel de ayuda de la pantalla ---------- */
  function botonTutorial(tutorial) {
    return crear("button", { type: "button", onclick: () => { cerrar(); empezarTutorial(tutorial.id); } }, `Tutorial: ${tutorial.titulo}`);
  }

  async function pintar(campoEnfocado) {
    const datos = await cargar();
    const panel = $("#panelAyuda");
    const cuerpo = $("#ayudaCuerpo");
    const vista = vistaActual();
    const pantalla = datos.pantallas[vista];
    cuerpo.replaceChildren();
    if (datos.sinAyuda) {
      cuerpo.append(crear("p", {}, "La ayuda todavía no se ha generado. Ejecuta «npm run docs» en la carpeta documentacion y recarga la página."));
    } else {
      if (campoEnfocado && datos.campos[campoEnfocado]) {
        const campo = datos.campos[campoEnfocado];
        cuerpo.append(crear("section", { class: "ayuda-campo-actual" }, crear("h3", {}, campo.titulo), crear("p", {}, campo.texto)));
      }
      const bloque = crear("div", { class: "ayuda-contenido" });
      // Este HTML lo genera el propio proyecto desde sus archivos Markdown; no viene de fuera.
      bloque.innerHTML = pantalla ? pantalla.html : "<p>Para esta pantalla no hay ayuda escrita todavía.</p>";
      cuerpo.append(bloque);
    }
    $("#ayudaTitulo").textContent = pantalla ? pantalla.titulo : "Ayuda";
    const enlace = $("#ayudaManual");
    enlace.href = pantalla?.manual ? `ayuda/${pantalla.manual}` : "ayuda/index.html";
    $("#ayudaTutoriales").replaceChildren(...(datos.tutoriales || []).map(botonTutorial));
    panel.hidden = false;
    $("#botonAyuda").setAttribute("aria-expanded", "true");
    $("#ayudaTitulo").focus();
  }

  function abrir(campo = "") {
    if (!$("#panelAyuda").hidden && !campo) return cerrar();
    anterior = document.activeElement;
    return pintar(campo);
  }

  function cerrar() {
    $("#panelAyuda").hidden = true;
    $("#botonAyuda").setAttribute("aria-expanded", "false");
    if (anterior && anterior.isConnected) anterior.focus();
    else $("#botonAyuda").focus();
    anterior = null;
  }

  $("#botonAyuda").addEventListener("click", () => abrir());
  $("#cerrarAyuda").addEventListener("click", cerrar);

  document.addEventListener("keydown", (e) => {
    if (e.key === "F1") {
      e.preventDefault();
      // Si el foco está en un campo con ayuda, se enseña también su explicación.
      const campo = document.activeElement?.closest?.("[data-ayuda]")?.dataset.ayuda || "";
      if ($("#aplicacion").hidden) return;
      abrir(campo);
    } else if (e.key === "Escape" && !$("#panelAyuda").hidden) {
      cerrar();
    }
  });

  decorar();
  return { abrir, cerrar, decorar };
}
