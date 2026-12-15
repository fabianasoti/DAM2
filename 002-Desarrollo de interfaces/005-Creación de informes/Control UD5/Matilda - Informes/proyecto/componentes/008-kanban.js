import { ComponenteBase, definir } from "./001-base.js";
import { claveDia, desdeClave } from "./005-fechas.js";

export const COLUMNAS = { pendiente: "Por hacer", curso: "En curso", hecho: "Hecho" };

/**
 * <mt-kanban titulo-pendiente="Por hacer" titulo-curso="En curso" titulo-hecho="Hecho" hoy="AAAA-MM-DD">
 * Propiedad: tareas = [{ id, titulo, materia, limite, estado, completada }]
 * Métodos: anadir(datos), mover(id, estado), eliminar(id)
 * Eventos: mt-cambio, mt-completada, mt-editar
 */
export class Kanban extends ComponenteBase {
  static get observedAttributes() { return ["titulo-pendiente", "titulo-curso", "titulo-hecho", "hoy"]; }

  constructor() {
    super();
    this.lista = [];
    this.criterio = null;
    this.notas = {};
  }

  /** Función que decide qué tarjetas se ven. No borra nada. */
  get filtro() { return this.criterio; }
  set filtro(funcion) {
    this.criterio = typeof funcion === "function" ? funcion : null;
    if (this.isConnected) this.pintar();
  }
  /** Texto extra por tarjeta: { idDeTarea: "25 min dedicados" } */
  get etiquetas() { return { ...this.notas }; }
  set etiquetas(objeto) {
    this.notas = { ...objeto };
    if (this.isConnected) this.pintar();
  }

  get tareas() { return this.lista.map((t) => ({ ...t })); }
  set tareas(lista) {
    this.lista = Array.isArray(lista) ? lista.map((t) => ({ ...t })) : [];
    if (this.isConnected) this.pintar();
  }
  get hoy() { return this.texto("hoy", claveDia()); }

  anadir({ titulo, materia = "", limite = "", estado = "pendiente" } = {}) {
    const limpio = String(titulo ?? "").trim();
    if (!limpio) return null;
    const id = `t${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
    const tarea = { id, titulo: limpio, materia: String(materia).trim(), limite,
      estado: COLUMNAS[estado] ? estado : "pendiente", completada: "" };
    if (tarea.estado === "hecho") tarea.completada = this.hoy;
    this.lista.push(tarea);
    this.cambio();
    return { ...tarea };
  }

  mover(id, estado) {
    const tarea = this.lista.find((t) => t.id === id);
    if (!tarea || !COLUMNAS[estado] || tarea.estado === estado) return false;
    tarea.estado = estado;
    tarea.completada = estado === "hecho" ? this.hoy : "";
    this.cambio();
    if (estado === "hecho") {
      this.emitir("mt-completada", { tarea: { ...tarea }, enPlazo: !tarea.limite || tarea.completada <= tarea.limite });
    }
    return true;
  }

  eliminar(id) {
    const antes = this.lista.length;
    this.lista = this.lista.filter((t) => t.id !== id);
    if (this.lista.length === antes) return false;
    this.cambio();
    return true;
  }

  cambio() {
    if (this.isConnected) this.pintar();
    this.emitir("mt-cambio", { tareas: this.tareas });
  }

  pintar() {
    const tablero = this.crear("div", { class: "tablero" });
    const claves = Object.keys(COLUMNAS);
    claves.forEach((estado, indice) => {
      const titulo = this.texto(`titulo-${estado}`, COLUMNAS[estado]);
      const columna = this.crear("section", { class: `columna ${estado}`, "data-estado": estado, "aria-label": titulo });
      const tareas = this.lista.filter((t) => t.estado === estado && (!this.criterio || this.criterio({ ...t })));
      columna.append(this.crear("h3", {}, `${titulo} (${tareas.length})`));
      for (const tarea of tareas) columna.append(this.tarjeta(tarea, claves, indice));
      if (!tareas.length) columna.append(this.crear("p", { class: "vacia" }, this.criterio ? "Nada coincide." : "Nada por aquí."));
      columna.addEventListener("dragover", (e) => { e.preventDefault(); columna.classList.add("encima"); });
      columna.addEventListener("dragleave", () => columna.classList.remove("encima"));
      columna.addEventListener("drop", (e) => {
        e.preventDefault();
        columna.classList.remove("encima");
        this.mover(e.dataTransfer.getData("text/plain"), estado);
      });
      tablero.append(columna);
    });
    this.montar(ESTILOS, tablero);
  }

  tarjeta(tarea, claves, indice) {
    const tarjeta = this.crear("article", { class: "tarjeta", draggable: "true", "data-id": tarea.id });
    tarjeta.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", tarea.id));
    tarjeta.append(this.crear("h4", {}, tarea.titulo));
    if (tarea.materia) tarjeta.append(this.crear("span", { class: "materia" }, tarea.materia));
    if (tarea.limite) {
      const tarde = (tarea.completada || this.hoy) > tarea.limite;
      const fecha = desdeClave(tarea.limite).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
      tarjeta.append(this.crear("span", { class: tarde ? "plazo tarde" : "plazo" },
        tarde ? `Fuera de plazo: ${fecha}` : `Para el ${fecha}`));
    }
    if (this.notas[tarea.id]) tarjeta.append(this.crear("span", { class: "extra" }, this.notas[tarea.id]));
    // Botones además de arrastrar: así también funciona con teclado y en móvil.
    const acciones = this.crear("div", { class: "acciones" });
    const boton = (texto, nombre, accion) => {
      const b = this.crear("button", { type: "button", "aria-label": `${nombre}: ${tarea.titulo}`, title: nombre }, texto);
      b.addEventListener("click", accion);
      acciones.append(b);
    };
    if (indice > 0) boton("←", "Mover atrás", () => this.mover(tarea.id, claves[indice - 1]));
    if (indice < claves.length - 1) boton("→", "Mover adelante", () => this.mover(tarea.id, claves[indice + 1]));
    boton("Editar", "Editar", () => this.emitir("mt-editar", { tarea: { ...tarea } }));
    boton("✕", "Eliminar", () => {
      const permitido = this.dispatchEvent(new CustomEvent("mt-antes-eliminar", { cancelable: true, detail: { tarea: { ...tarea } } }));
      if (permitido) this.eliminar(tarea.id);
    });
    tarjeta.append(acciones);
    return tarjeta;
  }
}

const ESTILOS = `
  .tablero { display: grid; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); gap: 1rem; }
  .columna { border-radius: 1.25rem; padding: .75rem; background: var(--col-pendiente, #F7E3EC); min-height: 10rem; }
  .columna.curso { background: var(--col-curso, #FBF0CC); }
  .columna.hecho { background: var(--col-hecho, #DDEBE0); }
  .columna.encima { outline: 3px dashed var(--cta, #C73871); }
  h3 { margin: .25rem .25rem .75rem; font-size: 1rem; }
  .tarjeta { background: var(--surface, #fff); border-radius: 1rem; padding: .75rem; margin-bottom: .6rem;
             display: grid; gap: .35rem; cursor: grab; }
  h4 { margin: 0; font-size: .95rem; overflow-wrap: anywhere; }
  .materia { justify-self: start; font-size: .75rem; padding: .1rem .6rem; border-radius: 999px;
             background: var(--surface-alt, #D5DCDF); }
  .plazo { font-size: .75rem; }
  .extra { font-size: .75rem; font-weight: 600; color: var(--success, #40654A); }
  .tarde { color: var(--danger-text, #C23B38); font-weight: 600; }
  .acciones { display: flex; gap: .3rem; flex-wrap: wrap; }
  .acciones button { font-size: .75rem; padding: .2rem .6rem; }
  .vacia { font-size: .85rem; opacity: .7; text-align: center; }
`;

definir("mt-kanban", Kanban);
