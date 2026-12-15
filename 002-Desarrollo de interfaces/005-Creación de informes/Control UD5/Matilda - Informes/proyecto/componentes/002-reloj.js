/**
 * Lógica del temporizador, sin nada de pantalla (por eso se puede probar sola).
 * El tiempo se calcula con la hora real, así no se atrasa aunque
 * el navegador frene la pestaña en segundo plano.
 */
export const METODOS = {
  pomodoro: { nombre: "Pomodoro", ritmo: "25 + 5", trabajo: 25, descanso: 5, descansoLargo: 15, ciclos: 4,
    ayuda: "25 minutos de concentración y 5 de descanso. Cada 4 rondas, descanso largo.",
    ideal: "Cuando cuesta arrancar: memorizar, hacer ejercicios, ordenar o resolver pendientes cortos." },
  "52-17": { nombre: "52 / 17", ritmo: "52 + 17", trabajo: 52, descanso: 17, descansoLargo: 17, ciclos: 4,
    ayuda: "52 minutos seguidos y 17 de descanso lejos de la pantalla.",
    ideal: "Redactar, leer temas largos o avanzar un proyecto que pide continuidad." },
  profundo: { nombre: "Bloque profundo", ritmo: "90 + 20", trabajo: 90, descanso: 20, descansoLargo: 20, ciclos: 2,
    ayuda: "Una sesión larga sin interrupciones. Prepara todo antes de empezar.",
    ideal: "Tareas difíciles: programar, diseñar o resolver un problema que exige pensar a fondo." },
  flowtime: { nombre: "Flowtime", ritmo: "sin límite", trabajo: 0, descanso: 0, descansoLargo: 0, ciclos: 4,
    ayuda: "El reloj cuenta hacia delante. Paras tú, y el descanso es la quinta parte de lo trabajado.",
    ideal: "Trabajo creativo o manual en el que no quieres que una alarma te corte." },
  personalizado: { nombre: "A tu medida", ritmo: "tú eliges", trabajo: 30, descanso: 5, descansoLargo: 15, ciclos: 4,
    ayuda: "Tú decides los minutos y las rondas.",
    ideal: "Cuando ya conoces tu ritmo o el tiempo que tienes es el que es." }
};

export class Reloj {
  constructor(config = {}, ahora = () => Date.now()) {
    this.ahora = ahora;
    this.configurar(config);
  }

  configurar({ metodo = "pomodoro", trabajo, descanso, descansoLargo, ciclos } = {}) {
    this.metodo = METODOS[metodo] ? metodo : "pomodoro";
    const base = METODOS[this.metodo];
    const elegir = (valor, defecto) => (Number(valor) > 0 ? Number(valor) : defecto);
    this.trabajo = this.metodo === "flowtime" ? 0 : elegir(trabajo, base.trabajo);
    this.descanso = elegir(descanso, base.descanso);
    this.descansoLargo = elegir(descansoLargo, base.descansoLargo);
    this.ciclos = elegir(ciclos, base.ciclos);
    this.reiniciar();
  }

  reiniciar() {
    this.fase = "trabajo";          // "trabajo" | "descanso" | "descanso-largo"
    this.rondas = 0;                // rondas de estudio terminadas
    this.enMarcha = false;
    this.acumulado = 0;             // segundos ya contados de la fase actual
    this.desde = 0;
    this.descansoFlow = 0;
  }

  /** Segundos que dura la fase actual (0 = sin límite). */
  duracion() {
    if (this.metodo === "flowtime") return this.fase === "trabajo" ? 0 : this.descansoFlow;
    const minutos = { trabajo: this.trabajo, descanso: this.descanso, "descanso-largo": this.descansoLargo };
    return Math.round(minutos[this.fase] * 60);
  }

  transcurrido() {
    const enCurso = this.enMarcha ? (this.ahora() - this.desde) / 1000 : 0;
    return Math.floor(this.acumulado + enCurso);
  }

  /** Lo que se muestra: cuenta atrás, o cuenta hacia delante en flowtime. */
  segundos() {
    const total = this.duracion();
    return total ? Math.max(0, total - this.transcurrido()) : this.transcurrido();
  }

  iniciar() {
    if (this.enMarcha) return false;
    this.enMarcha = true;
    this.desde = this.ahora();
    return true;
  }

  pausar() {
    if (!this.enMarcha) return false;
    this.acumulado += (this.ahora() - this.desde) / 1000;
    this.enMarcha = false;
    return true;
  }

  terminada() {
    const total = this.duracion();
    return total > 0 && this.transcurrido() >= total;
  }

  /** Pasa a la fase siguiente. Devuelve qué se acaba de terminar. */
  avanzar() {
    const total = this.duracion();
    const hechos = total ? Math.min(this.transcurrido(), total) : this.transcurrido();
    const anterior = this.fase;
    if (anterior === "trabajo") {
      this.rondas += 1;
      if (this.metodo === "flowtime") this.descansoFlow = Math.max(60, Math.round(hechos / 5));
      this.fase = this.metodo !== "flowtime" && this.rondas % this.ciclos === 0 ? "descanso-largo" : "descanso";
    } else {
      this.fase = "trabajo";
    }
    this.enMarcha = false;
    this.acumulado = 0;
    return { fase: anterior, segundos: hechos };
  }
}

export function formatearReloj(segundos) {
  const dos = (n) => String(n).padStart(2, "0");
  const horas = Math.floor(segundos / 3600);
  const resto = `${dos(Math.floor((segundos % 3600) / 60))}:${dos(segundos % 60)}`;
  return horas ? `${horas}:${resto}` : resto;
}
