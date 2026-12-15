/** Herramienta propia para diseñar y probar los componentes cambiando sus propiedades. */
import { claveDia, sumarDias } from "../componentes/index.js";
import { $, crear } from "./002-comun.js";

const hoy = claveDia();
export const FICHAS = {
  "mt-temporizador": {
    atributos: { metodo: "pomodoro", trabajo: "", descanso: "", ciclos: "" },
    metodos: ["iniciar", "pausar", "saltar", "reiniciar"],
    eventos: ["mt-inicio", "mt-pausa", "mt-fase", "mt-metodo"]
  },
  "mt-anillo": {
    atributos: { valor: "3", maximo: "5", etiqueta: "Progreso", unidad: "", color: "" },
    metodos: ["incrementar"], eventos: ["mt-completo"]
  },
  "mt-racha": {
    atributos: { titulo: "Racha", semanas: "12" }, metodos: ["marcar"], eventos: ["mt-dia"],
    preparar: (e) => { e.dias = [1, 2, 3, 6, 7].map((n) => sumarDias(hoy, -n)); }
  },
  "mt-insignia": {
    atributos: { nombre: "Logro", descripcion: "Ejemplo", simbolo: "★", progreso: "1", meta: "3", color: "" },
    metodos: ["desbloquear"], eventos: ["mt-desbloqueada", "mt-seleccion"]
  },
  "mt-kanban": {
    atributos: { "titulo-pendiente": "", "titulo-curso": "", "titulo-hecho": "" }, metodos: [],
    eventos: ["mt-cambio", "mt-completada", "mt-editar"],
    preparar: (e) => { e.tareas = [{ id: "a", titulo: "Leer el tema 3", materia: "Interfaces", limite: sumarDias(hoy, 2), estado: "pendiente", completada: "" }]; }
  }
};

function registrar(evento) {
  $("#registro .vacio")?.remove();
  const detalle = JSON.stringify(evento.detail);
  $("#registro").prepend(crear("li", {}, `${evento.type} ${detalle.length > 90 ? `${detalle.slice(0, 90)}…` : detalle}`));
  while ($("#registro").children.length > 8) $("#registro").lastChild.remove();
}

function codigo(componente) {
  $("#codigo").textContent = componente.outerHTML;
}

export function elegir(etiqueta) {
  const ficha = FICHAS[etiqueta];
  const componente = crear(etiqueta, {});
  for (const [nombre, valor] of Object.entries(ficha.atributos)) if (valor) componente.setAttribute(nombre, valor);
  ficha.preparar?.(componente);
  for (const evento of ficha.eventos) componente.addEventListener(evento, registrar);
  $("#escenario").replaceChildren(componente);

  $("#campos").replaceChildren(...Object.entries(ficha.atributos).map(([nombre, valor]) => {
    const entrada = crear("input", { name: nombre, placeholder: "por defecto" });
    entrada.value = valor;
    entrada.addEventListener("input", () => {
      if (entrada.value) componente.setAttribute(nombre, entrada.value);
      else componente.removeAttribute(nombre);
      codigo(componente);
    });
    return crear("label", {}, nombre, entrada);
  }));
  $("#metodos").replaceChildren(...ficha.metodos.map((m) =>
    crear("button", { type: "button", onclick: () => { componente[m](); codigo(componente); } }, `${m}()`)));
  $("#tituloMetodos").hidden = !ficha.metodos.length;
  $("#registro").replaceChildren(crear("li", { class: "vacio" }, "Usa el componente o sus métodos y aquí aparecerán sus eventos."));
  codigo(componente);
}

$("#componente").replaceChildren(...Object.keys(FICHAS).map((e) => crear("option", { value: e }, `<${e}>`)));
$("#componente").addEventListener("change", (e) => elegir(e.target.value));
$("#propiedades").addEventListener("submit", (e) => e.preventDefault());
elegir("mt-temporizador");
