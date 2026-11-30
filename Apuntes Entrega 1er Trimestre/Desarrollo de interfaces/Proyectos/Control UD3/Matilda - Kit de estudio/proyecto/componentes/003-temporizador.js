import { ComponenteBase, definir } from "./001-base.js";
import { Reloj, METODOS, formatearReloj } from "./002-reloj.js";

const NOMBRES_FASE = { trabajo: "Concentración", descanso: "Descanso", "descanso-largo": "Descanso largo" };

/**
 * <mt-temporizador metodo="pomodoro" trabajo="25" descanso="5" descanso-largo="15" ciclos="4">
 * Eventos: mt-inicio, mt-pausa, mt-tick, mt-fase, mt-metodo
 */
export class Temporizador extends ComponenteBase {
  static get observedAttributes() { return ["metodo", "trabajo", "descanso", "descanso-largo", "ciclos"]; }

  constructor() {
    super();
    this.reloj = new Reloj();
    this.intervalo = null;
    this.configurado = false;
  }

  connectedCallback() {
    if (!this.configurado) this.configurar();
    this.pintar();
    if (this.reloj.enMarcha) this.arrancarIntervalo();
  }

  disconnectedCallback() {
    this.pararIntervalo();
  }

  attributeChangedCallback(nombre, anterior, nuevo) {
    if (anterior === nuevo || !this.isConnected) return;
    this.configurar();
    this.pintar();
  }

  configurar() {
    this.pararIntervalo();
    this.reloj.configurar({
      metodo: this.texto("metodo", "pomodoro"),
      trabajo: this.getAttribute("trabajo"),
      descanso: this.getAttribute("descanso"),
      descansoLargo: this.getAttribute("descanso-largo"),
      ciclos: this.getAttribute("ciclos")
    });
    this.configurado = true;
  }

  /* ---------- Propiedades ---------- */
  get metodo() { return this.reloj.metodo; }
  set metodo(valor) { this.setAttribute("metodo", valor); }
  get fase() { return this.reloj.fase; }
  get segundos() { return this.reloj.segundos(); }
  get enMarcha() { return this.reloj.enMarcha; }

  /* ---------- Métodos ---------- */
  elegirMetodo(clave) {
    if (!METODOS[clave] || clave === this.metodo) return;
    // Al cambiar de método se descartan los minutos del anterior.
    for (const a of ["trabajo", "descanso", "descanso-largo", "ciclos"]) this.removeAttribute(a);
    this.metodo = clave;
    this.shadowRoot.querySelector(`[data-metodo="${clave}"]`)?.focus();
    this.emitir("mt-metodo", { metodo: this.metodo });
  }

  iniciar() {
    if (!this.reloj.iniciar()) return;
    this.arrancarIntervalo();
    this.pintar();
    this.emitir("mt-inicio", { fase: this.fase });
  }

  pausar() {
    if (!this.reloj.pausar()) return;
    this.pararIntervalo();
    this.pintar();
    this.emitir("mt-pausa", { fase: this.fase, segundos: this.reloj.transcurrido() });
  }

  reiniciar() {
    this.pararIntervalo();
    this.reloj.reiniciar();
    this.pintar();
  }

  /** Termina la fase actual (a mano o porque se agotó el tiempo). */
  saltar() {
    this.pararIntervalo();
    const terminada = this.reloj.avanzar();
    this.pintar();
    this.emitir("mt-fase", { ...terminada, siguiente: this.fase, rondas: this.reloj.rondas });
  }

  /** Comprueba el tiempo. Lo llama el intervalo (y las pruebas). */
  actualizar() {
    if (this.reloj.terminada()) {
      this.saltar();
      return;
    }
    this.refrescar();
    this.emitir("mt-tick", { fase: this.fase, segundos: this.segundos });
  }

  arrancarIntervalo() {
    this.pararIntervalo();
    this.intervalo = setInterval(() => this.actualizar(), 500);
  }

  pararIntervalo() {
    clearInterval(this.intervalo);
    this.intervalo = null;
  }

  /** Actualiza solo la cifra y la barra, sin reconstruir los botones. */
  refrescar() {
    const cifra = this.shadowRoot.querySelector(".cifra");
    if (!cifra) return;
    cifra.textContent = formatearReloj(this.segundos);
    const total = this.reloj.duracion();
    this.shadowRoot.querySelector("progress").value = total ? this.reloj.transcurrido() / total : 0;
  }

  pintar() {
    const caja = this.crear("section", { class: `caja ${this.fase}`, "aria-label": "Temporizador de concentración" });

    // Cada método es una tarjeta visible: se comparan sin abrir un desplegable.
    const metodos = this.crear("div", { class: "metodos", role: "group", "aria-label": "Método de trabajo" });
    for (const [clave, datos] of Object.entries(METODOS)) {
      const opcion = this.crear("button", { type: "button", class: "metodo", "data-metodo": clave,
        "aria-pressed": String(clave === this.metodo) });
      opcion.append(this.crear("strong", {}, datos.nombre), this.crear("small", {}, datos.ritmo));
      opcion.addEventListener("click", () => this.elegirMetodo(clave));
      metodos.append(opcion);
    }
    const explicacion = this.crear("div", { class: "explicacion", role: "status" });
    explicacion.append(this.crear("p", {}, METODOS[this.metodo].ayuda),
      this.crear("p", { class: "ideal" }, `Ideal para: ${METODOS[this.metodo].ideal}`));
    caja.append(metodos, explicacion);

    if (this.metodo === "personalizado") caja.append(this.camposPersonalizados());

    caja.append(
      this.crear("p", { class: "fase", role: "status" }, `${NOMBRES_FASE[this.fase]} · ronda ${this.reloj.rondas + (this.fase === "trabajo" ? 1 : 0)}`),
      this.crear("p", { class: "cifra", role: "timer" }, formatearReloj(this.segundos)),
      this.crear("progress", { max: "1", value: "0", "aria-label": "Avance de la fase" })
    );

    const botones = this.crear("div", { class: "botones" });
    const boton = (texto, accion, clase = "") => {
      const b = this.crear("button", { type: "button", class: clase }, texto);
      b.addEventListener("click", accion);
      botones.append(b);
    };
    boton(this.enMarcha ? "Pausar" : "Empezar", () => (this.enMarcha ? this.pausar() : this.iniciar()), "principal");
    boton(this.fase === "trabajo" ? "Terminar y guardar" : "Saltar descanso", () => this.saltar());
    boton("Reiniciar", () => this.reiniciar());
    caja.append(botones);

    this.montar(ESTILOS, caja);
    this.refrescar();
  }

  camposPersonalizados() {
    const grupo = this.crear("div", { class: "campos" });
    const campos = [["trabajo", "Estudio (min)", this.reloj.trabajo], ["descanso", "Descanso (min)", this.reloj.descanso],
      ["descanso-largo", "Largo (min)", this.reloj.descansoLargo], ["ciclos", "Rondas", this.reloj.ciclos]];
    for (const [atributo, texto, valor] of campos) {
      const etiqueta = this.crear("label", {}, texto);
      const entrada = this.crear("input", { type: "number", min: "1", max: "240", name: atributo });
      entrada.value = valor;
      entrada.addEventListener("change", () => {
        this.setAttribute(atributo, entrada.value);
        this.emitir("mt-metodo", { metodo: this.metodo });
      });
      etiqueta.append(entrada);
      grupo.append(etiqueta);
    }
    return grupo;
  }
}

const ESTILOS = `
  .caja { text-align: center; padding: 1.75rem 1.25rem; border-radius: 1.5rem; background: var(--surface, #fff);
          box-shadow: 0 6px 24px rgb(34 70 83 / .08); container-type: inline-size; }
  .metodos { display: grid; grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr)); gap: .5rem; }
  .metodo { display: grid; gap: .1rem; border-radius: 1rem; padding: .7rem .5rem; }
  .metodo[aria-pressed="true"] { background: var(--cta-suave, #F7E3EC); border-color: var(--cta, #C73871); box-shadow: inset 0 0 0 1px var(--cta, #C73871); }
  .metodo small { opacity: .75; }
  .explicacion { text-align: left; background: var(--bg, #F9F8F4); border-radius: 1rem; padding: .75rem 1rem; margin-top: .75rem; }
  .explicacion p { margin: .15rem 0; font-size: .9rem; }
  .ideal { font-weight: 600; }
  input { border: 1px solid var(--border, #D5DCDF); border-radius: .75rem; padding: .35rem .6rem; background: var(--surface, #fff); }
  .campos { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; margin-top: .75rem; }
  .campos label { display: grid; font-size: .8rem; }
  .campos input { width: 6rem; }
  .fase { margin: 1.25rem 0 0; font-weight: 600; color: var(--cta, #C73871); }
  .descanso .fase, .descanso-largo .fase { color: var(--success, #40654A); }
  .cifra { font-family: var(--font-mono, monospace); font-size: clamp(2rem, 20cqi, 7rem); margin: 0; line-height: 1.15; white-space: nowrap; }
  progress { width: min(28rem, 100%); height: .6rem; accent-color: var(--cta, #C73871); }
  .botones { display: flex; gap: .6rem; justify-content: center; flex-wrap: wrap; margin-top: 1.25rem; }
  .botones button { padding: .65rem 1.4rem; }
`;

definir("mt-temporizador", Temporizador);
