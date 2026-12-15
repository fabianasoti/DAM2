import { ComponenteBase, definir } from "./001-base.js";

/**
 * <mt-insignia nombre="Logro" descripcion="" simbolo="★" color="" progreso="0" meta="1" conseguida>
 * Eventos: mt-desbloqueada (una sola vez), mt-seleccion
 */
export class Insignia extends ComponenteBase {
  static get observedAttributes() { return ["nombre", "descripcion", "simbolo", "color", "progreso", "meta", "conseguida"]; }

  get conseguida() { return this.hasAttribute("conseguida"); }
  get meta() { return this.numero("meta", 1, 1); }
  get progreso() { return Math.min(this.meta, this.numero("progreso", 0)); }
  set progreso(v) {
    this.setAttribute("progreso", v);
    if (Number(v) >= this.meta) this.desbloquear();
  }

  desbloquear() {
    if (this.conseguida) return false;
    this.setAttribute("conseguida", "");
    this.emitir("mt-desbloqueada", { nombre: this.texto("nombre", "Logro") });
    return true;
  }

  pintar() {
    const nombre = this.texto("nombre", "Logro");
    const estado = this.conseguida ? "Conseguido" : `${this.progreso} de ${this.meta}`;
    const boton = this.crear("button", { type: "button", class: this.conseguida ? "si" : "no",
      "aria-label": `${nombre}. ${estado}` });
    const medalla = this.crear("span", { class: "medalla", "aria-hidden": "true" }, this.texto("simbolo", "★"));
    const color = this.texto("color", "");
    if (color && this.conseguida) medalla.style.background = color;
    boton.append(medalla, this.crear("strong", {}, nombre),
      this.crear("small", {}, this.texto("descripcion", "")), this.crear("em", {}, estado));
    boton.addEventListener("click", () => this.emitir("mt-seleccion", { nombre, conseguida: this.conseguida }));
    this.montar(ESTILOS, boton);
  }
}

const ESTILOS = `
  button { display: grid; justify-items: center; gap: .25rem; width: 100%; height: 100%; padding: 1rem .75rem;
           border-radius: 1.25rem; align-content: start; }
  .medalla { width: 3.5rem; height: 3.5rem; border-radius: 50%; display: grid; place-content: center;
             font-size: 1.6rem; background: var(--surface-alt, #D5DCDF); }
  .si .medalla { background: var(--warning, #E4C259); }
  .no .medalla { filter: grayscale(1); }
  small { font-size: .75rem; }
  em { font-size: .75rem; font-style: normal; font-weight: 600; }
  .si em { color: var(--success, #40654A); }
`;

definir("mt-insignia", Insignia);
