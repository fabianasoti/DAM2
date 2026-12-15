/** La pizarra de «Hoy»: piezas que se mueven y se quitan, frases propias, atajos y pegatinas. */
import { nuevoId, PIEZAS, ATAJOS } from "./001-datos.js";
import { $, crear, avisar } from "./002-comun.js";

/* Pegatinas pixel art: cada letra es un cuadrito de su color. */
const COLORES = { r: "#DCA3B9", d: "#C73871", y: "#E4C259", o: "#ED9F77", g: "#86915D", a: "#224653", w: "#FFFFFF" };
export const DIBUJOS = {
  flor: ["..rr.rr..", ".rrrrrrr.", ".rrryrrr.", "..ryyyr..", ".rrryrrr.", ".rr.g.rr.", "....g.gg.", ".gg.ggg..", "..ggg....", "....g...."],
  sol: ["....o....", ".o.....o.", "...yyy...", "..yyyyy..", "o.yyyyy.o", "..yyyyy..", "...yyy...", ".o.....o.", "....o...."],
  luna: ["...yyy..", "..yy....", ".yy.....", ".yy....y", ".yy.....", ".yyy..y.", "..yyyyy.", "...yyy.."],
  estrella: ["....y....", "...yyy...", "...yyy...", "yyyyyyyyy", ".yyayayy.", "..yyyyy..", "..yyyyy..", ".yyy.yyy.", ".y.....y."],
  corazon: [".dd...dd.", "dwwd.dddd", "dwddddddd", "ddddddddd", ".ddddddd.", "..ddddd..", "...ddd...", "....d...."],
  chincheta: ["..dddd..", ".dwddddd", ".dddddd.", "..dddd..", ".dddddd.", "...aa...", "...a....", "...a...."]
};
const LADO_MAXIMO = 240; // las imágenes subidas se reducen para que quepan en el navegador

function dibujo(nombre) {
  const filas = DIBUJOS[nombre] || DIBUJOS.flor;
  const SVG = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", `0 0 ${Math.max(...filas.map((f) => f.length))} ${filas.length}`);
  svg.setAttribute("shape-rendering", "crispEdges");
  svg.setAttribute("aria-hidden", "true");
  filas.forEach((fila, y) => [...fila].forEach((letra, x) => {
    if (!COLORES[letra]) return;
    const cuadro = document.createElementNS(SVG, "rect");
    for (const [k, v] of Object.entries({ x, y, width: 1, height: 1, fill: COLORES[letra] })) cuadro.setAttribute(k, v);
    svg.append(cuadro);
  }));
  return svg;
}

const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));

/** Lee una imagen y la devuelve reducida como texto «data:», lista para guardarse. */
function reducirImagen(archivo) {
  return new Promise((resolver, fallar) => {
    const lector = new FileReader();
    lector.onerror = fallar;
    lector.onload = () => {
      const imagen = new Image();
      imagen.onerror = fallar;
      imagen.onload = () => {
        const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
        const lienzo = document.createElement("canvas");
        lienzo.width = Math.round(imagen.width * escala);
        lienzo.height = Math.round(imagen.height * escala);
        lienzo.getContext("2d").drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
        resolver(lienzo.toDataURL("image/png"));
      };
      imagen.src = lector.result;
    };
    lector.readAsDataURL(archivo);
  });
}

/** Sigue al ratón o al dedo desde que se pulsa un elemento hasta que se suelta. */
function arrastre(elemento, alEmpezar) {
  elemento.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    elemento.focus(); // para poder seguir con el teclado
    elemento.setPointerCapture?.(e.pointerId);
    const { alMover, alSoltar } = alEmpezar(e);
    const soltar = () => {
      elemento.removeEventListener("pointermove", alMover);
      elemento.removeEventListener("pointerup", soltar);
      elemento.removeEventListener("pointercancel", soltar);
      alSoltar();
    };
    elemento.addEventListener("pointermove", alMover);
    elemento.addEventListener("pointerup", soltar);
    elemento.addEventListener("pointercancel", soltar);
  });
}

const FLECHAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const HUECO = 20;        // separación entre piezas, en px
const ALTO_SUPUESTO = 200; // si aún no se puede medir

/** acciones: { id de atajo: función que lo ejecuta } */
export function iniciarPizarra(app, acciones) {
  const mesa = $("#mesa");
  const capa = $("#pegatinas");
  const cajon = $("#cajon");
  let decorando = false;
  let elegida = ""; // pieza o pegatina seleccionada
  // Historial de la mesa (deshacer y rehacer). Las imágenes subidas no entran: pesan mucho.
  let seguida = null, actual = "", pasado = [], futuro = [];

  const pizarra = () => app.estado.pizarra;
  const piezaElegida = () => pizarra().piezas.find((p) => p.id === elegida);
  const pegatina = () => pizarra().pegatinas.find((p) => p.id === elegida);
  const estrecha = () => Boolean(window.matchMedia?.("(max-width: 760px)").matches);
  const vigia = window.ResizeObserver ? new ResizeObserver(() => { if (mesa.offsetWidth) acomodar(); }) : null;

  /* ---------- Historial ---------- */
  const foto = () => JSON.stringify({ piezas: pizarra().piezas, pegatinas: pizarra().pegatinas, atajos: pizarra().atajos });

  function vigilar() {
    if (seguida === pizarra()) return;
    seguida = pizarra(); // datos nuevos (copia o ejemplo): el historial empieza de cero
    actual = foto();
    pasado = [];
    futuro = [];
  }

  /** Se llama al terminar cada cambio: lo guarda y permite deshacerlo. */
  function registrar() {
    const nueva = foto();
    if (nueva !== actual) {
      pasado.push(actual);
      if (pasado.length > 50) pasado.shift();
      actual = nueva;
      futuro = [];
    }
    app.guardar();
    pintarHerramientas();
  }

  function volver(origen, destino) {
    vigilar();
    if (!origen.length) return;
    destino.push(actual);
    actual = origen.pop();
    const antes = JSON.parse(actual);
    antes.pegatinas = antes.pegatinas.filter((p) => p.dibujo || pizarra().propias.some((i) => i.id === p.propia));
    Object.assign(pizarra(), antes);
    app.guardar();
    pintar();
  }
  const deshacer = () => volver(pasado, futuro);
  const rehacer = () => volver(futuro, pasado);

  function guardarYPintar() {
    registrar();
    pintar();
  }

  /* ---------- Modo decorar ---------- */
  function decorar(si) {
    decorando = si;
    if (!si) elegida = "";
    $("#decorar").setAttribute("aria-pressed", String(si));
    $("#decorar").textContent = si ? "Listo" : "Decorar mi mesa";
    pintar();
  }
  $("#decorar").addEventListener("click", () => decorar(!decorando));

  /* ---------- Colocación ----------
     x: % del ancho de la mesa · y: píxeles · ancho: sextos de la mesa.
     Mientras no se mueva nada, las piezas se ordenan solas. */
  function elementoDe(pieza) {
    if (pieza.tipo !== "frase") return mesa.querySelector(`[data-pieza="${pieza.tipo}"]`);
    let elemento = mesa.querySelector(`[data-frase="${pieza.id}"]`);
    if (!elemento) {
      elemento = crear("article", { class: "tarjeta pieza frase", "data-frase": pieza.id });
      mesa.append(elemento);
      vigia?.observe(elemento);
    }
    return elemento;
  }

  const porcentaje = (pieza) => (pieza.ancho / 6) * 100;
  const alto = (pieza) => elementoDe(pieza).offsetHeight || ALTO_SUPUESTO;
  const sinColocar = (pieza) => !Number.isFinite(pieza.x) || !Number.isFinite(pieza.y);

  /** Filas ordenadas, de izquierda a derecha. */
  function filas() {
    const sitios = new Map();
    let columna = 0, y = 0, altoFila = 0;
    for (const pieza of pizarra().piezas) {
      if (columna + pieza.ancho > 6.01) {
        y += altoFila + HUECO;
        columna = altoFila = 0;
      }
      sitios.set(pieza, { x: (columna / 6) * 100, y });
      columna += pieza.ancho;
      altoFila = Math.max(altoFila, alto(pieza));
    }
    return sitios;
  }

  function colocarPieza(pieza, sitio = pieza) {
    const elemento = elementoDe(pieza);
    elemento.style.setProperty("--x", `${sitio.x}%`);
    elemento.style.setProperty("--y", `${sitio.y}px`);
    elemento.style.setProperty("--w", `${porcentaje(pieza)}%`);
    elemento.style.zIndex = pieza.z;
    elemento.style.order = Math.round(sitio.y) * 10 + Math.round(sitio.x / 10); // orden en pantallas estrechas
  }

  /** La mesa crece hasta donde llegue lo que tiene encima. */
  function ajustarAlto() {
    const fondos = pizarra().piezas.map((p) => (parseFloat(elementoDe(p).style.getPropertyValue("--y")) || 0) + alto(p));
    fondos.push(...pizarra().pegatinas.map((p) => p.y + p.tam));
    mesa.style.minHeight = `${Math.max(240, ...fondos) + (decorando ? 160 : HUECO)}px`;
  }

  function acomodar() {
    const auto = pizarra().piezas.some(sinColocar) ? filas() : null;
    for (const pieza of pizarra().piezas) colocarPieza(pieza, sinColocar(pieza) ? auto.get(pieza) : pieza);
    ajustarAlto();
  }

  /** Antes del primer movimiento se fija dónde está cada pieza ahora mismo. */
  function fijar() {
    if (!pizarra().piezas.some(sinColocar)) return;
    const auto = filas();
    for (const pieza of pizarra().piezas) if (sinColocar(pieza)) Object.assign(pieza, auto.get(pieza));
  }

  function moverPieza(pieza, x, y) {
    pieza.x = limitar(x, 0, Math.max(0, 100 - porcentaje(pieza)));
    pieza.y = limitar(Math.round(y), 0, 4000);
    colocarPieza(pieza);
    ajustarAlto();
  }

  const seTocan = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h && b.y < a.y + a.h;
  const marco = (p, y = p.y) => ({ x: p.x, y, w: porcentaje(p), h: alto(p) });

  /** Al agrandar una pieza, las que quedarían tapadas bajan para dejarle sitio. */
  function estirar(pieza, ancho, antes) {
    pieza.ancho = limitar(ancho, 1.5, 6);
    pieza.x = Math.min(antes.get(pieza).x, 100 - porcentaje(pieza));
    colocarPieza(pieza);
    const puestas = [marco(pieza)];
    const tocabaAntes = (otra) => seTocan({ ...antes.get(pieza) }, antes.get(otra));
    for (const otra of pizarra().piezas.filter((p) => p !== pieza).sort((a, b) => antes.get(a).y - antes.get(b).y)) {
      otra.y = antes.get(otra).y;
      if (!tocabaAntes(otra)) {
        let choque;
        while ((choque = puestas.find((m) => seTocan(m, marco(otra))))) otra.y = Math.round(choque.y + choque.h + HUECO);
      }
      if (otra.y !== antes.get(otra).y) puestas.push(marco(otra));
      colocarPieza(otra);
    }
    ajustarAlto();
  }
  const posiciones = () => new Map(pizarra().piezas.map((p) => [p, marco(p)]));

  /* ---------- Capas ---------- */
  const todo = () => [...pizarra().piezas, ...pizarra().pegatinas];

  function cambiarCapa(delante) {
    const objeto = piezaElegida() || pegatina();
    if (!objeto) return;
    const orden = todo().filter((o) => o !== objeto).sort((a, b) => a.z - b.z);
    if (delante) orden.push(objeto);
    else orden.unshift(objeto);
    orden.forEach((o, i) => { o.z = i + 1; });
    guardarYPintar();
  }
  const arriba = () => Math.max(0, ...todo().map((o) => o.z)) + 1;

  /* ---------- Piezas: se agarran por cualquier hueco y se dejan donde sea ---------- */
  mesa.addEventListener("pointerdown", (e) => {
    if (!decorando || e.button > 0) return;
    const elemento = e.target.closest(".pieza");
    if (!elemento) return;
    const pieza = pizarra().piezas.find((p) => elementoDe(p) === elemento);
    if (!pieza) return;
    seleccionar(pieza.id);
    const control = e.target.closest("button, input, textarea, select, a, label");
    // Con el dedo solo se arrastra desde «Mover», para poder deslizar la página.
    if ((control && !control.classList.contains("asa")) || (!control && e.pointerType === "touch") || estrecha()) return;
    e.preventDefault();
    control?.focus();
    const ancho = mesa.clientWidth || 1000;
    const inicio = { x: e.clientX, y: e.clientY + (window.scrollY || 0) };
    const mover = (m) => {
      if (inicio.px === undefined) {
        fijar();
        Object.assign(inicio, { px: pieza.x, py: pieza.y });
      }
      // Cerca del borde de la ventana, la página se desplaza sola.
      if (m.clientY > window.innerHeight - 60) window.scrollBy(0, 14);
      else if (m.clientY < 60) window.scrollBy(0, -14);
      elemento.classList.add("arrastrando");
      moverPieza(pieza, inicio.px + ((m.clientX - inicio.x) / ancho) * 100, inicio.py + m.clientY + (window.scrollY || 0) - inicio.y);
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
      elemento.classList.remove("arrastrando");
      registrar();
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
  });

  function mandos(pieza) {
    const nombre = PIEZAS[pieza.tipo];
    const boton = (clase, texto, etiqueta) => crear("button", { type: "button", class: `mando ${clase}`, "aria-label": `${etiqueta}: ${nombre}`, title: etiqueta }, texto);

    const asa = boton("asa", "✥ Mover", "Arrastra para mover");
    asa.addEventListener("keydown", (e) => {
      if (!FLECHAS[e.key]) return;
      e.preventDefault();
      fijar();
      moverPieza(pieza, pieza.x + FLECHAS[e.key][0] * 2, pieza.y + FLECHAS[e.key][1] * 16);
      registrar();
    });

    const esquina = boton("estirar", "⤡", "Arrastra para cambiar el ancho");
    arrastre(esquina, (e) => {
      seleccionar(pieza.id);
      let antes;
      const columna = (mesa.clientWidth || 1000) / 6;
      const inicio = { x: e.clientX, ancho: pieza.ancho };
      return {
        alMover: (m) => {
          if (!antes) {
            fijar();
            antes = posiciones();
          }
          estirar(pieza, inicio.ancho + (m.clientX - inicio.x) / columna, antes);
        },
        alSoltar: registrar
      };
    });
    esquina.addEventListener("keydown", (e) => {
      if (!FLECHAS[e.key]) return;
      e.preventDefault();
      fijar();
      estirar(pieza, pieza.ancho + (FLECHAS[e.key][0] || FLECHAS[e.key][1]) * 0.5, posiciones());
      registrar();
    });

    const quitar = boton("quitar", "✕", "Quitar de la mesa");
    quitar.addEventListener("click", () => quitarObjeto(pieza));
    return [asa, quitar, esquina];
  }

  function rellenarFrase(pieza) {
    let contenido;
    if (decorando) {
      contenido = crear("textarea", { "aria-label": "Tu frase", maxlength: "120", rows: "3" });
      contenido.value = pieza.texto;
      contenido.addEventListener("change", () => { pieza.texto = contenido.value.trim(); registrar(); });
    } else {
      contenido = crear("p", { class: "lema" }, pieza.texto || "Aquí va tu frase.");
    }
    elementoDe(pieza).replaceChildren(contenido);
  }

  function pintarAtajos() {
    const elegidos = pizarra().atajos.filter((id) => ATAJOS[id]);
    $("#atajos").replaceChildren(...(elegidos.length
      ? elegidos.map((id) => crear("li", {}, crear("button", { type: "button", "data-atajo": id, onclick: () => acciones[id]() }, ATAJOS[id])))
      : [crear("li", { class: "vacio" }, "Elige tus atajos favoritos en «Decorar mi mesa».")]));
  }

  function pintarPiezas() {
    mesa.querySelectorAll(".mando").forEach((m) => m.remove());
    const usadas = new Set(pizarra().piezas.map(elementoDe));
    for (const elemento of mesa.querySelectorAll("[data-frase]")) if (!usadas.has(elemento)) elemento.remove();
    for (const elemento of mesa.children) elemento.hidden = !usadas.has(elemento);
    for (const pieza of pizarra().piezas) {
      const elemento = elementoDe(pieza);
      if (pieza.tipo === "frase") rellenarFrase(pieza);
      elemento.hidden = false;
      elemento.classList.toggle("elegida", pieza.id === elegida);
      if (decorando) elemento.append(...mandos(pieza));
    }
    $("#mesaVacia").hidden = pizarra().piezas.length > 0;
  }

  /* ---------- Cajón de decoración ---------- */
  function ponerPieza(tipo) {
    const id = tipo === "frase" ? nuevoId("f") : tipo;
    const pieza = { id, tipo, ancho: ["rachas", "logros"].includes(tipo) ? 6 : tipo === "frase" ? 2 : 3, texto: "", z: arriba() };
    if (pizarra().piezas.length && !pizarra().piezas.some(sinColocar)) {
      pieza.x = 0; // en una mesa ya colocada, lo nuevo va debajo de todo
      pieza.y = Math.max(...pizarra().piezas.map((p) => p.y + alto(p))) + HUECO;
    }
    pizarra().piezas.push(pieza);
    elegida = id;
    guardarYPintar();
    elementoDe(pieza).scrollIntoView?.({ block: "center" });
  }

  function pintarCajon() {
    const puestas = pizarra().piezas.map((p) => p.tipo);
    $("#anadirPiezas").replaceChildren(...Object.entries(PIEZAS)
      .filter(([tipo]) => tipo === "frase" || !puestas.includes(tipo))
      .map(([tipo, nombre]) => crear("button", { type: "button", "data-poner": tipo, onclick: () => ponerPieza(tipo) }, `+ ${nombre}`)));

    $("#elegirAtajos").replaceChildren(...Object.entries(ATAJOS).map(([id, nombre]) => {
      const casilla = crear("input", { type: "checkbox", value: id });
      casilla.checked = pizarra().atajos.includes(id);
      casilla.addEventListener("change", () => {
        pizarra().atajos = Object.keys(ATAJOS).filter((a) => (a === id ? casilla.checked : pizarra().atajos.includes(a)));
        guardarYPintar();
      });
      return crear("label", {}, casilla, nombre);
    }));

    const muestra = (contenido, etiqueta, datos) => {
      const boton = crear("button", { type: "button", class: "muestra-pegatina", "aria-label": `Pegar ${etiqueta}`, title: `Pegar ${etiqueta}`,
        onclick: () => pegar(datos) });
      boton.append(contenido);
      return boton;
    };
    $("#coleccion").replaceChildren(
      ...Object.keys(DIBUJOS).map((nombre) => muestra(dibujo(nombre), nombre, { dibujo: nombre })),
      ...pizarra().propias.map((p, i) => muestra(crear("img", { src: p.src, alt: "" }), `mi imagen ${i + 1}`, { propia: p.id })));

  }

  /* ---------- Pegatinas ---------- */
  /** Se pegan en una esquina, turnándose, para no taparse unas a otras. */
  function pegar(datos) {
    const tam = datos.propia ? 96 : 56;
    const abajo = Math.max(0, (mesa.clientHeight || tam) - tam - 160);
    const esquinas = [[100, 0], [0, 0], [100, abajo], [0, abajo]];
    const [x, y] = esquinas[pizarra().pegatinas.length % esquinas.length];
    const nueva = { id: nuevoId("p"), dibujo: "", propia: "", x, y, tam, giro: 0, z: arriba(), ...datos };
    pizarra().pegatinas.push(nueva);
    elegida = nueva.id;
    guardarYPintar();
  }

  function colocar(elemento, p) {
    elemento.style.width = `${p.tam}px`;
    elemento.style.left = `calc((100% - ${p.tam}px) * ${p.x / 100})`;
    elemento.style.top = `${p.y}px`;
    elemento.style.zIndex = p.z;
    elemento.style.transform = `rotate(${p.giro}deg)`;
  }

  function seleccionar(id) {
    elegida = id;
    for (const caja of capa.children) caja.classList.toggle("elegida", caja.dataset.id === id);
    for (const pieza of pizarra().piezas) elementoDe(pieza).classList.toggle("elegida", pieza.id === id);
    pintarHerramientas();
  }

  function quitarObjeto(objeto) {
    pizarra().piezas = pizarra().piezas.filter((x) => x !== objeto);
    pizarra().pegatinas = pizarra().pegatinas.filter((x) => x !== objeto);
    elegida = "";
    guardarYPintar();
  }

  /** Las pegatinas y las frases se pueden duplicar; el resto de piezas son únicas. */
  function duplicar(objeto) {
    const esPieza = Boolean(objeto.tipo);
    if (esPieza && objeto.tipo !== "frase") return;
    if (esPieza) fijar();
    const copia = { ...objeto, id: nuevoId(esPieza ? "f" : "p"), z: arriba() };
    copia.x = limitar(objeto.x > 60 ? objeto.x - 8 : objeto.x + 8, 0, 100 - (esPieza ? porcentaje(copia) : 0));
    copia.y = objeto.y + 24;
    pizarra()[esPieza ? "piezas" : "pegatinas"].push(copia);
    elegida = copia.id;
    guardarYPintar();
  }

  /** Cambia el tamaño sin que la pegatina se desplace de su sitio. */
  function redimensionar(p, tam) {
    const ancho = mesa.clientWidth || 0;
    const nuevo = Math.round(limitar(tam, 32, 240));
    if (ancho > nuevo && ancho > p.tam) {
      const centro = ((ancho - p.tam) * p.x) / 100 + p.tam / 2;
      p.x = limitar(((centro - nuevo / 2) / (ancho - nuevo)) * 100, 0, 100);
    }
    p.y = Math.max(0, Math.round(p.y - (nuevo - p.tam) / 2));
    p.tam = nuevo;
  }

  const girar = (p, grados) => { p.giro = ((Math.round(grados) % 360) + 360) % 360; };

  /** Como en Canva: se arrastra la imagen y los botones van sobre ella. */
  function elementoPegatina(p, i) {
    const marco = crear("div", { class: "pegatina", "data-id": p.id });
    marco.classList.toggle("elegida", p.id === elegida);
    const imagen = p.dibujo ? dibujo(p.dibujo) : crear("img", { src: pizarra().propias.find((x) => x.id === p.propia).src, alt: "", draggable: "false" });
    const cuerpo = crear("button", { type: "button", class: "cuerpo",
      "aria-label": `Pegatina ${i + 1}: ${p.dibujo || "imagen propia"}. Flechas para moverla, más y menos para el tamaño, R para girar, Suprimir para quitarla` });
    cuerpo.append(imagen);
    cuerpo.disabled = !decorando;
    marco.append(cuerpo);
    colocar(marco, p);
    if (!decorando) return marco;

    const cambiar = () => { colocar(marco, p); ajustarAlto(); registrar(); };
    /* Datos del arrastre medidos desde el centro de la pegatina. */
    const desdeCentro = (e) => {
      const caja = marco.getBoundingClientRect();
      const x = e.clientX - (caja.left + caja.width / 2);
      const y = e.clientY - (caja.top + caja.height / 2);
      return { distancia: Math.hypot(x, y), angulo: (Math.atan2(y, x) * 180) / Math.PI };
    };
    const tirador = (clase, texto, etiqueta) => {
      const boton = crear("button", { type: "button", class: `tirador ${clase}`, "aria-label": etiqueta, title: etiqueta }, texto);
      marco.append(boton);
      return boton;
    };

    cuerpo.addEventListener("click", () => seleccionar(p.id));
    arrastre(cuerpo, (e) => {
      seleccionar(p.id);
      const area = capa.getBoundingClientRect();
      const inicio = { x: e.clientX, y: e.clientY, px: p.x, py: p.y };
      return {
        alMover: (m) => {
          p.x = limitar(inicio.px + ((m.clientX - inicio.x) / Math.max(1, area.width - p.tam)) * 100, 0, 100);
          p.y = limitar(Math.round(inicio.py + m.clientY - inicio.y), 0, 4000);
          colocar(marco, p);
          ajustarAlto();
        },
        alSoltar: registrar
      };
    });

    arrastre(tirador("rotar", "↻", "Arrastra para girar"), () => ({
      alMover: (m) => {
        const grados = desdeCentro(m).angulo + 90; // el tirador está arriba
        const recto = Math.round(grados / 90) * 90;
        girar(p, Math.abs(grados - recto) < 5 ? recto : grados); // se «pega» al ponerlo derecho
        colocar(marco, p);
      },
      alSoltar: registrar
    }));

    arrastre(tirador("escalar", "⤡", "Arrastra para cambiar el tamaño"), (e) => {
      const inicio = { distancia: Math.max(1, desdeCentro(e).distancia), tam: p.tam };
      return {
        alMover: (m) => { redimensionar(p, inicio.tam * (desdeCentro(m).distancia / inicio.distancia)); colocar(marco, p); },
        alSoltar: registrar
      };
    });

    tirador("copiar", "⧉", "Duplicar").addEventListener("click", () => duplicar(p));
    tirador("borrar", "✕", "Despegar").addEventListener("click", () => quitarObjeto(p));

    marco.addEventListener("keydown", (e) => {
      if (e.key === "Delete") return quitarObjeto(p);
      if (FLECHAS[e.key]) {
        p.x = limitar(p.x + FLECHAS[e.key][0] * 2, 0, 100);
        p.y = limitar(p.y + FLECHAS[e.key][1] * 8, 0, 4000);
      } else if (e.key === "+") redimensionar(p, p.tam + 8);
      else if (e.key === "-") redimensionar(p, p.tam - 8);
      else if (e.key.toLowerCase() === "r") girar(p, p.giro + 15);
      else return;
      e.preventDefault();
      seleccionar(p.id);
      cambiar();
    });
    return marco;
  }

  // Pulsar en el fondo quita la selección.
  document.addEventListener("pointerdown", (e) => { if (decorando && !e.target.closest(".pegatina, .pieza, #herramientas")) seleccionar(""); });

  /* ---------- Barra de herramientas y atajos de teclado ---------- */
  function pintarHerramientas() {
    const objeto = piezaElegida() || pegatina();
    $('[data-orden="deshacer"]').disabled = !pasado.length;
    $('[data-orden="rehacer"]').disabled = !futuro.length;
    for (const orden of ["delante", "detras", "quitar"]) $(`[data-orden="${orden}"]`).disabled = !objeto;
    $('[data-orden="duplicar"]').disabled = !objeto || Boolean(objeto.tipo && objeto.tipo !== "frase");
  }

  const ORDENES = {
    deshacer, rehacer,
    delante: () => cambiarCapa(true),
    detras: () => cambiarCapa(false),
    duplicar: () => duplicar(piezaElegida() || pegatina()),
    quitar: () => quitarObjeto(piezaElegida() || pegatina()),
    ordenar: () => {
      for (const pieza of pizarra().piezas) delete pieza.x, delete pieza.y;
      guardarYPintar();
    },
    listo: () => decorar(false)
  };
  $("#herramientas").addEventListener("click", (e) => ORDENES[e.target.closest("[data-orden]")?.dataset.orden]?.());

  document.addEventListener("keydown", (e) => {
    const tecla = e.key.toLowerCase();
    if (!(e.ctrlKey || e.metaKey) || (tecla !== "z" && tecla !== "y")) return;
    if ($("#aplicacion").hidden || $('[data-vista="hoy"]').hidden) return;
    if (e.target.closest?.('textarea, input:not([type="checkbox"])')) return; // al escribir manda el navegador
    e.preventDefault();
    if (tecla === "y" || e.shiftKey) rehacer();
    else deshacer();
  });

  // Si cambia el tamaño de una pieza o de la ventana, la mesa se vuelve a acomodar.
  window.addEventListener("resize", acomodar);
  for (const elemento of mesa.children) vigia?.observe(elemento);

  $("#subirImagen").addEventListener("change", async (e) => {
    const archivo = e.target.files[0];
    e.target.value = "";
    if (!archivo) return;
    // Solo imágenes de mapa de bits: un SVG puede llevar código dentro.
    if (!["image/png", "image/jpeg", "image/webp"].includes(archivo.type)) return avisar("Prueba con una imagen PNG, JPG o WebP.");
    let src;
    try {
      src = await reducirImagen(archivo);
    } catch {
      return avisar("No he podido abrir esa imagen. ¿Probamos con otra?");
    }
    anadirImagen(src);
  });

  function anadirImagen(src) {
    const imagen = { id: nuevoId("i"), src };
    pizarra().propias.push(imagen);
    if (!app.guardar()) { // no cabe: se deshace para no perder el resto de cambios
      pizarra().propias.pop();
      return;
    }
    pegar({ propia: imagen.id });
  }

  $("#vaciarImagenes").addEventListener("click", () => {
    const usadas = new Set(pizarra().pegatinas.map((p) => p.propia));
    const antes = pizarra().propias.length;
    pizarra().propias = pizarra().propias.filter((i) => usadas.has(i.id));
    avisar(antes === pizarra().propias.length ? "Todas tus imágenes están pegadas en la mesa." : "He recogido las imágenes que no usabas.");
    guardarYPintar();
  });

  function pintar() {
    vigilar();
    $("#pizarra").classList.toggle("decorando", decorando);
    cajon.hidden = !decorando;
    $("#herramientas").hidden = !decorando;
    pintarPiezas();
    pintarAtajos();
    capa.replaceChildren(...pizarra().pegatinas.map(elementoPegatina));
    if (decorando) pintarCajon();
    acomodar();
    pintarHerramientas();
  }

  return { pintar, decorar, acomodar, anadirImagen };
}
