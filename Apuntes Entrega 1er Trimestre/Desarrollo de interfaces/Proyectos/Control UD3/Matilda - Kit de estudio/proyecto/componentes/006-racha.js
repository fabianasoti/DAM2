import { ComponenteBase, definir } from "./001-base.js";
import { claveDia, desdeClave, sumarDias, rachaActual, mejorRacha } from "./005-fechas.js";

/**
 * <mt-racha titulo="Racha" semanas="12" hoy="AAAA-MM-DD">
 * Propiedad: dias = ["2026-11-29", ...]
 * Eventos: mt-dia (al pulsar un día)
 */
export class Racha extends ComponenteBase {
  static get observedAttributes() { return ["titulo", "semanas", "hoy"]; }

  constructor() {
    super();
    this.marcados = [];
  }

  get dias() { return [...this.marcados]; }
  set dias(lista) {
    this.marcados = Array.isArray(lista) ? [...new Set(lista)] : [];
    if (this.isConnected) this.pintar();
  }
  get hoy() { return this.texto("hoy", claveDia()); }
  get actual() { return rachaActual(this.marcados, this.hoy); }
  get mejor() { return mejorRacha(this.marcados); }

  marcar(dia = this.hoy) {
    this.dias = [...this.marcados, dia];
  }

  pintar() {
    const semanas = Math.min(53, this.numero("semanas", 12, 1));
    const titulo = this.texto("titulo", "Racha");
    const hoy = this.hoy;
    // La rejilla empieza en lunes y acaba en el domingo de la semana actual.
    const diaSemana = (desdeClave(hoy).getDay() + 6) % 7;
    const inicio = sumarDias(hoy, -diaSemana - (semanas - 1) * 7);
    const marcados = new Set(this.marcados);

    const cabecera = this.crear("header");
    cabecera.append(this.crear("h3", {}, titulo),
      this.crear("p", { role: "status" }, `${this.actual} ${this.actual === 1 ? "día" : "días"} seguidos · mejor: ${this.mejor}`));

    const rejilla = this.crear("div", { class: "rejilla" });
    for (let i = 0; i < semanas * 7; i += 1) {
      const dia = sumarDias(inicio, i);
      const hecho = marcados.has(dia);
      const fecha = desdeClave(dia).toLocaleDateString("es-ES", { day: "numeric", month: "long" });
      const celda = this.crear("button", { type: "button", class: "dia", "data-dia": dia,
        "aria-label": `${fecha}: ${hecho ? "cumplido" : "sin actividad"}`, title: fecha }, hecho ? "✓" : "");
      if (hecho) celda.classList.add("hecho");
      if (dia === hoy) celda.classList.add("hoy");
      if (dia > hoy) celda.disabled = true;
      celda.addEventListener("click", () => this.emitir("mt-dia", { dia, hecho }));
      rejilla.append(celda);
    }
    this.montar(ESTILOS, cabecera, rejilla);
  }
}

const ESTILOS = `
  header { display: flex; justify-content: space-between; flex-wrap: wrap; gap: .5rem; align-items: baseline; }
  h3 { margin: 0; font-family: var(--font-display, Georgia, serif); font-weight: 400; font-size: 1.5rem; }
  p { margin: 0; font-size: .875rem; }
  .rejilla { display: grid; grid-template-rows: repeat(7, 1.1rem); grid-auto-flow: column;
             grid-auto-columns: 1.1rem; gap: .2rem; overflow-x: auto; padding: .5rem 0; }
  .dia { padding: 0; border-radius: .3rem; border: 0; background: var(--surface-alt, #D5DCDF);
         font-size: .65rem; line-height: 1; }
  .dia.hecho { background: var(--success, #40654A); color: #fff; }
  .dia.hoy { box-shadow: 0 0 0 2px var(--cta, #C73871); }
  .dia:disabled { opacity: .35; cursor: default; }
`;

definir("mt-racha", Racha);
