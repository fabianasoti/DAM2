/** La hoja de lectura: pinta un capítulo, lo pagina o lo desplaza, y sabe por dónde se va. */
import { cargarCapitulo } from "./002-epub.js";
import { colores, FUENTES } from "./003-preferencias.js";

const HUECO = 48; // separación entre columnas, en px
const PALABRAS_MINUTO = 200;

/** Progreso en todo el libro (0 a 1) según lo que ocupa cada capítulo. */
export function progresoGlobal(largos, capitulo, fraccion) {
  const total = largos.reduce((a, b) => a + b, 0) || 1;
  const antes = largos.slice(0, capitulo).reduce((a, b) => a + b, 0);
  return (antes + largos[capitulo] * fraccion) / total;
}

/** La operación inversa: de un punto del libro al capítulo y su fracción. */
export function posicionDe(largos, progreso) {
  const total = largos.reduce((a, b) => a + b, 0) || 1;
  let resto = Math.min(1, Math.max(0, progreso)) * total;
  for (let i = 0; i < largos.length; i += 1) {
    if (resto < largos[i] || i === largos.length - 1) {
      return { capitulo: i, fraccion: Math.min(1, resto / (largos[i] || 1)) };
    }
    resto -= largos[i];
  }
  return { capitulo: 0, fraccion: 0 };
}

/** Quita tildes y mayúsculas para buscar. */
export function simplificar(texto) {
  return [...texto.normalize("NFD")].filter((c) => c < "̀" || c > "ͯ").join("").toLowerCase();
}

export class Lector {
  constructor(visor, hoja, alCambiar) {
    this.visor = visor;
    this.hoja = hoja;
    this.alCambiar = alCambiar;
    this.libro = null;
    this.capitulo = 0;
    this.pagina = 0;
    this.paginas = 1;
    this.paso = 0;
    this.ajustes = null;
    this.urls = [];
    this.capitulos = [];  // { texto, palabras }
    this.automatico = 0;
    this.turno = 0;       // evita que dos cargas seguidas se pisen
    this.subrayadosDe = () => []; // la aplicación dice qué hay subrayado en cada capítulo
    this.volando = [];    // hojas de la animación en curso
    this.visor.addEventListener("scroll", () => { if (this.enScroll) this.avisar(); });
    // Si el foco cae en un enlace de otra página, se pasa a esa página en vez de descuadrar la hoja.
    this.hoja.addEventListener("focusin", (e) => {
      if (this.enScroll) return;
      this.visor.scrollLeft = 0;
      this.mostrarElemento(e.target);
      this.avisar();
    });
  }

  get enScroll() { return this.ajustes?.modo === "scroll"; }

  async abrir(libro, posicion = { capitulo: 0, fraccion: 0 }) {
    this.pararAutomatico();
    this.libro = null; // nadie calcula posiciones mientras se carga
    this.capitulos = [];
    for (let i = 0; i < libro.capitulos.length; i += 1) {
      const { contenedor, urls } = await cargarCapitulo(libro, i);
      urls.forEach((u) => URL.revokeObjectURL(u));
      const texto = contenedor.textContent;
      this.capitulos.push({ texto, palabras: texto.split(" ").filter((p) => p.trim()).length });
    }
    this.libro = libro;
    this.hoja.lang = libro.idioma;
    const capitulo = Math.min(Math.max(0, posicion.capitulo || 0), libro.capitulos.length - 1);
    await this.ir(capitulo, posicion.fraccion || 0);
  }

  cerrar() {
    this.pararAutomatico();
    this.libro = null;
    this.urls.forEach((u) => URL.revokeObjectURL(u));
    this.urls = [];
    this.hoja.replaceChildren();
  }

  async ir(capitulo, fraccion = 0, { ancla = "" } = {}) {
    if (!this.libro || capitulo < 0 || capitulo >= this.libro.capitulos.length) return false;
    const turno = (this.turno += 1);
    if (capitulo !== this.capitulo || !this.hoja.firstChild || this.cargado !== this.libro) {
      const { contenedor, urls } = await cargarCapitulo(this.libro, capitulo);
      if (turno !== this.turno) return false;
      this.urls.forEach((u) => URL.revokeObjectURL(u));
      this.urls = urls;
      this.hoja.replaceChildren(...contenedor.childNodes);
      for (const imagen of this.hoja.querySelectorAll("img")) imagen.addEventListener("load", () => this.recolocar());
      this.capitulo = capitulo;
      this.cargado = this.libro;
      this.pintarSubrayados();
    }
    this.medir();
    this.situar(fraccion);
    const destino = ancla && [...this.hoja.querySelectorAll("[id]")].find((e) => e.id === `ep-${ancla}`);
    if (destino) this.mostrarElemento(destino);
    this.avisar();
    return true;
  }

  /** Aplica colores, letra y espaciado, sin perder el sitio. */
  aplicar(ajustes) {
    const fraccion = this.fraccion();
    this.ajustes = ajustes;
    const { fondo, tinta } = colores(ajustes);
    // En la sección entera, para que el fondo y los botones de los lados usen el mismo tema.
    const estilo = (this.visor.closest("section") || this.visor.parentElement).style;
    estilo.setProperty("--hoja-fondo", fondo);
    estilo.setProperty("--hoja-tinta", tinta);
    estilo.setProperty("--hoja-fuente", FUENTES[ajustes.fuente].familia);
    estilo.setProperty("--hoja-tamano", `${ajustes.tamano}px`);
    estilo.setProperty("--hoja-interlineado", ajustes.interlineado);
    estilo.setProperty("--hoja-letras", `${ajustes.letras}em`);
    estilo.setProperty("--hoja-palabras", `${ajustes.palabras}em`);
    estilo.setProperty("--hoja-parrafo", `${ajustes.parrafo}em`);
    estilo.setProperty("--hoja-ancho", `${ajustes.columnas === "2" ? ajustes.ancho * 2 : ajustes.ancho}rem`);
    estilo.setProperty("--hoja-alineacion", ajustes.alineacion);
    estilo.setProperty("--hoja-guiones", ajustes.guiones ? "auto" : "manual");
    this.visor.dataset.modo = ajustes.modo;
    this.visor.dataset.animacion = ajustes.animacion;
    if (ajustes.modo !== "scroll") this.pararAutomatico();
    if (this.libro) {
      this.medir();
      this.situar(fraccion);
      this.avisar();
    }
  }

  medir() {
    const ancho = this.visor.clientWidth;
    if (this.enScroll) {
      this.hoja.style.columnWidth = "";
      this.hoja.style.transform = "";
      this.paginas = 1;
      this.paso = 0;
      return;
    }
    const columnas = this.ajustes?.columnas === "2" && ancho > 640 ? 2 : 1;
    this.hoja.style.columnWidth = `${Math.floor((ancho - HUECO * (columnas - 1)) / columnas)}px`;
    this.hoja.style.columnGap = `${HUECO}px`;
    this.paso = ancho + HUECO;
    this.paginas = ancho ? Math.max(1, Math.ceil((this.hoja.scrollWidth + HUECO) / this.paso - 0.05)) : 1;
  }

  situar(fraccion) {
    if (this.enScroll) {
      this.visor.scrollTop = fraccion * Math.max(0, this.visor.scrollHeight - this.visor.clientHeight);
      return;
    }
    this.visor.scrollTop = 0;
    this.visor.scrollLeft = 0;
    this.pagina = Math.min(this.paginas - 1, Math.max(0, Math.floor(fraccion * this.paginas + 0.001)));
    this.hoja.style.transform = `translateX(${-this.pagina * this.paso}px)`;
  }

  recolocar() {
    const fraccion = this.fraccion();
    this.medir();
    this.situar(fraccion);
    this.avisar();
  }

  fraccion() {
    if (this.enScroll) {
      const sobra = this.visor.scrollHeight - this.visor.clientHeight;
      return sobra > 0 ? this.visor.scrollTop / sobra : 0;
    }
    return this.pagina / this.paginas;
  }

  mostrarElemento(elemento) {
    if (this.enScroll) this.visor.scrollTop = elemento.offsetTop;
    else if (this.paso) this.situar(Math.floor(elemento.offsetLeft / this.paso) / this.paginas);
  }

  /** +1 página siguiente, -1 anterior. Al acabar el capítulo salta al de al lado. */
  async pasar(sentido) {
    if (!this.libro) return;
    if (this.enScroll) {
      const antes = this.visor.scrollTop;
      const maximo = this.visor.scrollHeight - this.visor.clientHeight;
      if (sentido > 0 ? antes < maximo - 2 : antes > 2) {
        const salto = sentido * this.visor.clientHeight * 0.85;
        if (this.visor.scrollBy) this.visor.scrollBy({ top: salto, behavior: this.sinMovimiento() ? "auto" : "smooth" });
        else this.visor.scrollTop += salto;
        return;
      }
    }
    // Se guarda una "foto" de la página actual, se cambia y se anima de una a otra.
    const antes = this.foto();
    if (!this.enScroll && this.pagina + sentido >= 0 && this.pagina + sentido < this.paginas) {
      this.pagina += sentido;
      this.hoja.style.transform = `translateX(${-this.pagina * this.paso}px)`;
      this.avisar();
    } else if (!(await this.ir(this.capitulo + sentido, sentido > 0 ? 0 : 0.999))) {
      return;
    }
    this.animar(sentido, antes);
  }

  sinMovimiento() {
    return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  }

  /** Copia de la página visible, colocada encima del mismo sitio. */
  foto() {
    const tipo = this.ajustes?.animacion;
    if (this.enScroll || tipo === "ninguna" || !this.visor.animate || this.sinMovimiento()) return null;
    const hojaVolante = document.createElement("div");
    hojaVolante.className = "volante";
    hojaVolante.setAttribute("aria-hidden", "true");
    const ventana = document.createElement("div");
    ventana.className = "ventana";
    Object.assign(ventana.style, { left: `${this.visor.offsetLeft}px`, top: `${this.visor.offsetTop}px`,
      width: `${this.visor.clientWidth}px`, height: `${this.visor.clientHeight}px` });
    const copia = this.hoja.cloneNode(true);
    for (const elemento of [copia, ...copia.querySelectorAll("[id]")]) elemento.removeAttribute("id");
    ventana.append(copia);
    hojaVolante.append(ventana);
    return hojaVolante;
  }

  animar(sentido, antes) {
    for (const vieja of this.volando.splice(0)) vieja.remove();
    if (!antes) return;
    const escritorio = this.visor.parentElement;
    const tipo = this.ajustes.animacion;
    const poner = (elemento) => { escritorio.append(elemento); this.volando.push(elemento); return elemento; };
    const quitar = () => { for (const v of this.volando.splice(0)) v.remove(); };
    let animacion;
    if (tipo === "fundido") {
      animacion = poner(antes).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: "forwards" });
    } else if (tipo === "deslizar") {
      // La página vieja sale hacia un lado y la nueva entra por el contrario, siempre en el sentido de lectura.
      const opciones = { duration: 330, easing: "ease-in-out", fill: "forwards" };
      this.visor.animate([{ transform: `translateX(${sentido * 100}%)` }, { transform: "translateX(0)" }], { duration: 330, easing: "ease-in-out" });
      animacion = poner(antes).animate([{ transform: "translateX(0)" }, { transform: `translateX(${-sentido * 100}%)` }], opciones);
    } else {
      // Pasar hoja: gira sobre el lomo. Hacia delante se levanta la vieja; hacia atrás se posa la nueva.
      const tumbada = { transform: "perspective(2200px) rotateY(-96deg)", filter: "brightness(.78)" };
      const plana = { transform: "perspective(2200px) rotateY(0deg)", filter: "brightness(1)" };
      const opciones = { duration: 620, easing: "cubic-bezier(.45, .05, .35, 1)", fill: "forwards" };
      if (sentido > 0) {
        animacion = poner(antes).animate([plana, tumbada], opciones);
      } else {
        const nueva = this.foto();
        poner(antes);
        animacion = poner(nueva).animate([tumbada, plana], opciones);
      }
    }
    animacion.onfinish = quitar;
  }

  /* ---------- Marcadores y subrayados ---------- */
  /** ¿Ese marcador cae en la página que se está viendo? */
  contiene(marca) {
    if (marca.capitulo !== this.capitulo) return false;
    if (this.enScroll) return Math.abs(marca.fraccion - this.fraccion()) < 0.03;
    return Math.min(this.paginas - 1, Math.floor(marca.fraccion * this.paginas + 0.001)) === this.pagina;
  }

  /** La selección actual como posiciones dentro del texto del capítulo. */
  seleccion() {
    const elegido = window.getSelection?.();
    if (!elegido || !elegido.rangeCount || elegido.isCollapsed) return null;
    const rango = elegido.getRangeAt(0);
    if (!this.hoja.contains(rango.startContainer) || !this.hoja.contains(rango.endContainer)) return null;
    const previo = document.createRange();
    previo.selectNodeContents(this.hoja);
    previo.setEnd(rango.startContainer, rango.startOffset);
    const texto = rango.toString();
    if (!texto.trim()) return null;
    const inicio = previo.toString().length;
    return { capitulo: this.capitulo, inicio, fin: inicio + texto.length, texto: texto.trim() };
  }

  /** Envuelve en <mark> los trozos guardados. El texto no cambia, así que las posiciones siguen valiendo. */
  pintarSubrayados() {
    for (const marca of this.hoja.querySelectorAll("mark.subrayado")) marca.replaceWith(...marca.childNodes);
    this.hoja.normalize();
    for (const subrayado of this.subrayadosDe(this.capitulo)) {
      const recorrido = document.createTreeWalker(this.hoja, 4); // 4 = solo nodos de texto
      const trozos = [];
      let posicion = 0;
      for (let nodo = recorrido.nextNode(); nodo; nodo = recorrido.nextNode()) {
        const desde = Math.max(0, subrayado.inicio - posicion);
        const hasta = Math.min(nodo.length, subrayado.fin - posicion);
        if (hasta > desde && nodo.nodeValue.slice(desde, hasta).trim()) trozos.push({ nodo, desde, hasta });
        posicion += nodo.length;
      }
      for (const { nodo, desde, hasta } of trozos) {
        const medio = desde > 0 ? nodo.splitText(desde) : nodo;
        if (hasta - desde < medio.length) medio.splitText(hasta - desde);
        const marca = document.createElement("mark");
        marca.className = `subrayado ${subrayado.color}`;
        marca.dataset.sub = subrayado.id;
        medio.replaceWith(marca);
        marca.append(medio);
      }
    }
  }

  async irASubrayado(subrayado) {
    const total = this.capitulos[subrayado.capitulo].texto.length || 1;
    await this.ir(subrayado.capitulo, subrayado.inicio / total);
    const marca = [...this.hoja.querySelectorAll("mark.subrayado")].find((m) => m.dataset.sub === subrayado.id);
    if (marca) {
      this.mostrarElemento(marca);
      this.avisar();
    }
  }

  alternarAutomatico() {
    if (this.automatico) { this.pararAutomatico(); return false; }
    if (!this.libro || !this.enScroll) return false;
    let anterior = null;
    let resto = this.visor.scrollTop;
    const avanzar = (ahora) => {
      if (anterior !== null) {
        if (Math.abs(this.visor.scrollTop - resto) > 3) resto = this.visor.scrollTop;
        resto += (this.ajustes.velocidad * (ahora - anterior)) / 1000;
        this.visor.scrollTop = resto;
      }
      anterior = ahora;
      if (this.visor.scrollTop >= this.visor.scrollHeight - this.visor.clientHeight - 1) {
        this.pararAutomatico();
        this.avisar();
        return;
      }
      this.automatico = requestAnimationFrame(avanzar);
    };
    this.automatico = requestAnimationFrame(avanzar);
    return true;
  }

  pararAutomatico() {
    if (this.automatico) cancelAnimationFrame(this.automatico);
    this.automatico = 0;
  }

  get largos() { return this.capitulos.map((c) => Math.max(1, c.texto.length)); }

  /** De un punto de la barra (0 a 1) a capítulo y fracción. */
  posicion(progreso) { return posicionDe(this.largos, progreso); }

  estado() {
    const fraccion = this.fraccion();
    // En páginas, estar en la última cuenta como capítulo leído.
    const leido = this.enScroll ? fraccion : (this.pagina + 1) / this.paginas;
    const progreso = progresoGlobal(this.largos, this.capitulo, fraccion);
    const quedan = this.capitulos.slice(this.capitulo + 1).reduce((a, c) => a + c.palabras, 0)
      + (this.capitulos[this.capitulo]?.palabras || 0) * (1 - Math.min(1, leido));
    const final = this.capitulo === this.capitulos.length - 1 && leido >= 0.999;
    // Con desplazamiento, una "página" es una pantalla.
    const alto = this.visor.clientHeight;
    const paginas = this.enScroll ? (alto ? Math.max(1, Math.ceil(this.visor.scrollHeight / alto)) : 1) : this.paginas;
    const pagina = this.enScroll ? Math.min(paginas - 1, Math.round(fraccion * (paginas - 1))) : this.pagina;
    return {
      capitulo: this.capitulo, fraccion, pagina, paginas,
      progreso: final ? 1 : progreso, minutos: Math.ceil(quedan / PALABRAS_MINUTO)
    };
  }

  avisar() {
    if (this.libro) this.alCambiar(this.estado());
  }

  /** Busca en todo el libro y devuelve fragmentos con su posición. */
  buscar(termino, maximo = 60) {
    const buscado = simplificar(termino.trim());
    if (buscado.length < 2) return [];
    const resultados = [];
    for (let i = 0; i < this.capitulos.length && resultados.length < maximo; i += 1) {
      const original = this.capitulos[i].texto.normalize("NFC");
      const texto = simplificar(original);
      for (let p = texto.indexOf(buscado); p >= 0 && resultados.length < maximo; p = texto.indexOf(buscado, p + buscado.length)) {
        resultados.push({ capitulo: i, fraccion: p / (texto.length || 1), termino: buscado,
          fragmento: `…${original.slice(Math.max(0, p - 40), p + buscado.length + 40).trim()}…` });
      }
    }
    return resultados;
  }

  async irAHallazgo({ capitulo, fraccion, termino }) {
    await this.ir(capitulo, fraccion);
    const bloques = [...this.hoja.querySelectorAll("p, li, h1, h2, h3, h4, blockquote, td, pre")];
    const total = this.capitulos[capitulo].texto.length || 1;
    // Entre los párrafos que contienen el término, el más cercano a la posición buscada.
    let mejor = null;
    let distancia = Infinity;
    for (const bloque of bloques) {
      if (!simplificar(bloque.textContent).includes(termino)) continue;
      const donde = this.hoja.textContent.indexOf(bloque.textContent) / total;
      if (Math.abs(donde - fraccion) < distancia) { mejor = bloque; distancia = Math.abs(donde - fraccion); }
    }
    this.hoja.querySelector(".hallazgo")?.classList.remove("hallazgo");
    if (mejor) {
      mejor.classList.add("hallazgo");
      this.mostrarElemento(mejor);
      this.avisar();
    }
  }
}
