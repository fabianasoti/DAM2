import { ComponenteBase, definir } from "./001-base.js";

const SVG = "http://www.w3.org/2000/svg";

/**
 * <mt-anillo valor="0" maximo="100" etiqueta="Progreso" unidad="" color="">
 * Eventos: mt-completo (al llegar al máximo)
 */
export class Anillo extends ComponenteBase {
  static get observedAttributes() { return ["valor", "maximo", "etiqueta", "unidad", "color"]; }

  get valor() { return this.numero("valor", 0); }
  set valor(v) { this.setAttribute("valor", v); }
  get maximo() { return this.numero("maximo", 100, 1); }
  set maximo(v) { this.setAttribute("maximo", v); }
  get porcentaje() { return Math.min(100, Math.round((this.valor / this.maximo) * 100)); }

  incrementar(cantidad = 1) {
    this.valor = Math.max(0, this.valor + cantidad);
  }

  attributeChangedCallback(nombre, anterior, nuevo) {
    super.attributeChangedCallback(nombre, anterior, nuevo);
    if (nombre !== "valor" || !this.isConnected || anterior === null) return;
    if (Number(anterior) < this.maximo && Number(nuevo) >= this.maximo) this.emitir("mt-completo", { valor: this.valor });
  }

  pintar() {
    const etiqueta = this.texto("etiqueta", "Progreso");
    const unidad = this.texto("unidad", "");
    const radio = 42;
    const vuelta = 2 * Math.PI * radio;

    const dibujo = document.createElementNS(SVG, "svg");
    dibujo.setAttribute("viewBox", "0 0 100 100");
    dibujo.setAttribute("aria-hidden", "true");
    for (const clase of ["fondo", "avance"]) {
      const circulo = document.createElementNS(SVG, "circle");
      for (const [k, v] of Object.entries({ class: clase, cx: 50, cy: 50, r: radio })) circulo.setAttribute(k, v);
      if (clase === "avance") {
        circulo.setAttribute("stroke-dasharray", vuelta.toFixed(2));
        circulo.setAttribute("stroke-dashoffset", (vuelta * (1 - this.porcentaje / 100)).toFixed(2));
        const color = this.texto("color", "");
        if (color) circulo.style.stroke = color;
      }
      dibujo.append(circulo);
    }

    const caja = this.crear("div", { class: "caja", role: "progressbar", "aria-label": etiqueta,
      "aria-valuemin": "0", "aria-valuemax": this.maximo, "aria-valuenow": Math.min(this.valor, this.maximo) });
    const centro = this.crear("div", { class: "centro" });
    centro.append(this.crear("strong", {}, `${this.porcentaje} %`),
      this.crear("span", {}, `${this.valor} / ${this.maximo} ${unidad}`.trim()));
    caja.append(dibujo, centro);
    this.montar(ESTILOS, caja, this.crear("p", {}, etiqueta));
  }
}

const ESTILOS = `
  :host { text-align: center; width: var(--tamano, 9rem); }
  .caja { position: relative; }
  svg { width: 100%; transform: rotate(-90deg); }
  circle { fill: none; stroke-width: 10; }
  .fondo { stroke: var(--surface-alt, #D5DCDF); }
  .avance { stroke: var(--cta, #C73871); stroke-linecap: round; transition: stroke-dashoffset .6s ease; }
  .centro { position: absolute; inset: 0; display: grid; place-content: center; }
  strong { font-size: 1.4rem; }
  span { font-size: .75rem; opacity: .8; }
  p { margin: .4rem 0 0; font-weight: 600; }
  @media (prefers-reduced-motion: reduce) { .avance { transition: none; } }
`;

definir("mt-anillo", Anillo);
