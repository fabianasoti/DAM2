/**
 * Clase base de los componentes Matilda.
 * Crea el Shadow DOM (estilos aislados), lee atributos con valor por defecto
 * y lanza eventos propios que salen del componente.
 */
export class ComponenteBase extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this.pintar();
  }

  attributeChangedCallback(nombre, anterior, nuevo) {
    if (anterior !== nuevo && this.isConnected) this.pintar();
  }

  /** Texto de un atributo, o el valor por defecto si no está. */
  texto(nombre, porDefecto) {
    const valor = this.getAttribute(nombre);
    return valor === null || valor === "" ? porDefecto : valor;
  }

  /** Número de un atributo. Si no es válido o baja del mínimo, vale el defecto. */
  numero(nombre, porDefecto, minimo = 0) {
    const valor = Number(this.texto(nombre, porDefecto));
    return Number.isFinite(valor) && valor >= minimo ? valor : porDefecto;
  }

  emitir(nombre, detalle = {}) {
    this.dispatchEvent(new CustomEvent(nombre, { detail: detalle, bubbles: true, composed: true }));
  }

  /** Crea un elemento. El texto se pone con textContent: nunca se interpreta como HTML. */
  crear(etiqueta, atributos = {}, contenido = "") {
    const elemento = document.createElement(etiqueta);
    for (const [clave, valor] of Object.entries(atributos)) elemento.setAttribute(clave, valor);
    elemento.textContent = contenido;
    return elemento;
  }

  /** Sustituye todo el contenido del Shadow DOM por los estilos y los nodos dados. */
  montar(estilos, ...nodos) {
    const hoja = document.createElement("style");
    hoja.textContent = ESTILOS_COMUNES + estilos;
    this.shadowRoot.replaceChildren(hoja, ...nodos);
  }
}

/* Los componentes usan variables CSS con un valor de reserva:
   así se ven bien solos y heredan el tema de la aplicación. */
const ESTILOS_COMUNES = `
  :host { display: block; font-family: var(--font-sans, system-ui, sans-serif); color: var(--text, #224653); }
  :host([hidden]) { display: none; }
  * { box-sizing: border-box; }
  button, select, input { font: inherit; color: inherit; }
  button { cursor: pointer; border: 1px solid var(--border, #D5DCDF); background: var(--surface, #fff);
           border-radius: 999px; padding: .4rem .9rem; }
  button:hover { border-color: var(--cta, #C73871); }
  button.principal { background: var(--cta, #C73871); border-color: var(--cta, #C73871); color: #fff; }
  button:focus-visible, select:focus-visible, input:focus-visible, [tabindex]:focus-visible {
    outline: 3px solid var(--focus-ring, #D2437A); outline-offset: 2px; }
`;

export function definir(etiqueta, clase) {
  if (!customElements.get(etiqueta)) customElements.define(etiqueta, clase);
}
