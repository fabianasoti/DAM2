/** La biblioteca: bibliotecas propias, clasificación, búsqueda, orden y vista. */
import * as biblioteca from "./004-biblioteca.js";

const CLAVE = "ready.bibliotecas";
export const ESTADOS = { pendiente: "Por leer", leyendo: "Leyendo", terminado: "Terminado" };
export const ORDENES = { recientes: "Abiertos hace poco", titulo: "Título", autor: "Autor", progreso: "Más avanzados" };
export const COLORES = { grafito: "#5B5F68", arena: "#B79A6B", salvia: "#7F9479", niebla: "#6F8CA6", malva: "#98809F", teja: "#B07566" };

/* ---------- Reglas (sin pantalla, para poder probarlas) ---------- */
export function validar(dado) {
  const lista = Array.isArray(dado?.lista) ? dado.lista : [];
  return {
    lista: lista.filter((b) => b && typeof b.id === "string" && typeof b.nombre === "string" && b.nombre.trim())
      .map((b) => ({ id: b.id, nombre: b.nombre.trim().slice(0, 40), color: Object.hasOwn(COLORES, b.color) ? b.color : "grafito" })),
    orden: Object.hasOwn(ORDENES, dado?.orden) ? dado.orden : "recientes",
    vista: dado?.vista === "lista" ? "lista" : "portadas"
  };
}

/** Lo que haya elegido la persona; si no, se deduce de lo leído. */
export function estadoDe(libro) {
  if (Object.hasOwn(ESTADOS, libro.estado || "")) return libro.estado;
  if ((libro.progreso || 0) >= 0.99) return "terminado";
  return (libro.progreso || 0) > 0.001 ? "leyendo" : "pendiente";
}

const sinTildes = (texto) => [...String(texto).normalize("NFD")].filter((c) => c < "̀" || c > "ͯ").join("").toLowerCase();

export function seleccionar(libros, { biblioteca: id = "", estado = "", texto = "", orden = "recientes" } = {}) {
  const buscado = sinTildes(texto.trim());
  const comparar = {
    recientes: (a, b) => (b.abierto || 0) - (a.abierto || 0),
    titulo: (a, b) => a.titulo.localeCompare(b.titulo, "es"),
    autor: (a, b) => (a.autor || "").localeCompare(b.autor || "", "es") || a.titulo.localeCompare(b.titulo, "es"),
    progreso: (a, b) => (b.progreso || 0) - (a.progreso || 0)
  }[orden];
  return libros.filter((l) => (!id || (l.bibliotecas || []).includes(id))
    && (!estado || estadoDe(l) === estado)
    && (!buscado || sinTildes(`${l.titulo} ${l.autor}`).includes(buscado))).sort(comparar);
}

function leer() {
  try { return validar(JSON.parse(localStorage.getItem(CLAVE))); } catch { return validar(); }
}

/* ---------- Pantalla ---------- */
export function iniciarEstante({ abrir, dialogo, avisar, crear, boton }) {
  const $ = (s) => document.querySelector(s);
  let datos = leer();
  let elegida = ""; // biblioteca que se está viendo ("" = todos)
  let libros = [];
  let direcciones = []; // portadas creadas, para liberarlas al repintar

  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { avisar("Este navegador no deja guardar tus bibliotecas.", true); }
  }

  const punto = (color) => crear("span", "", { class: "punto", style: `background:${COLORES[color]}`, "aria-hidden": "true" });

  function casilla(tipo, nombre, valor, texto, marcada, color) {
    const etiqueta = crear("label", "", { class: "eleccion" });
    const campo = crear("input", "", { type: tipo, name: nombre, value: valor });
    campo.checked = marcada;
    etiqueta.append(campo);
    if (color) etiqueta.append(punto(color));
    etiqueta.append(texto);
    return etiqueta;
  }

  /** Crear o cambiar una biblioteca. Devuelve la biblioteca, o null si se cancela. */
  async function editar(actual = null) {
    const nombre = crear("input", "", { type: "text", maxlength: "40", "aria-label": "Nombre de la biblioteca", placeholder: "Por ejemplo: Para el verano", class: "campo" });
    nombre.value = actual?.nombre || "";
    const colores = crear("fieldset", "", { class: "colores" });
    colores.append(crear("legend", "Color"), ...Object.keys(COLORES).map((c) =>
      casilla("radio", "color", c, c[0].toUpperCase() + c.slice(1), c === (actual?.color || "grafito"), c)));
    const si = await dialogo(actual ? "Editar biblioteca" : "Nueva biblioteca", [nombre, colores],
      [["Cancelar", false], [actual ? "Guardar" : "Crear", true, "principal"]]);
    if (!si) return null;
    const texto = nombre.value.trim();
    if (!texto) { avisar("Ponle un nombre a la biblioteca."); return null; }
    if (datos.lista.some((b) => b !== actual && sinTildes(b.nombre) === sinTildes(texto))) { avisar("Ya tienes una biblioteca con ese nombre."); return null; }
    const color = colores.querySelector("input:checked")?.value || "grafito";
    const resultado = actual || { id: `b${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}` };
    Object.assign(resultado, { nombre: texto, color });
    if (!actual) datos.lista.push(resultado);
    guardar();
    return resultado;
  }

  async function nueva() {
    const creada = await editar();
    if (!creada) return;
    elegida = creada.id;
    pintar();
  }

  async function eliminar(actual) {
    const si = await dialogo("Eliminar biblioteca", [crear("p", `Se eliminará «${actual.nombre}». Los libros no se borran.`)],
      [["Cancelar", false], ["Eliminar biblioteca", true, "principal"]]);
    if (!si) return;
    datos.lista = datos.lista.filter((b) => b !== actual);
    elegida = "";
    guardar();
    pintar();
  }

  /** En qué bibliotecas está un libro y cómo va su lectura. */
  async function clasificar(libro) {
    const dentro = libro.bibliotecas || [];
    const donde = crear("fieldset");
    donde.append(crear("legend", "Está en"), ...datos.lista.map((b) => casilla("checkbox", "en", b.id, b.nombre, dentro.includes(b.id), b.color)));
    if (!datos.lista.length) donde.append(crear("p", "Todavía no tienes bibliotecas. Escribe un nombre abajo para crear la primera."));
    const otra = crear("input", "", { type: "text", maxlength: "40", "aria-label": "Nueva biblioteca", placeholder: "Nueva biblioteca (opcional)", class: "campo" });
    donde.append(otra);
    const lectura = crear("fieldset");
    lectura.append(crear("legend", "Lectura"),
      casilla("radio", "estado", "", "Según lo leído", !libro.estado),
      ...Object.entries(ESTADOS).map(([valor, texto]) => casilla("radio", "estado", valor, texto, libro.estado === valor)));
    const si = await dialogo(`Clasificar «${libro.titulo}»`, [donde, lectura], [["Cancelar", false], ["Guardar", true, "principal"]]);
    if (!si) return;
    libro.bibliotecas = [...donde.querySelectorAll("[name=en]:checked")].map((c) => c.value);
    const texto = otra.value.trim();
    if (texto) {
      let destino = datos.lista.find((b) => sinTildes(b.nombre) === sinTildes(texto));
      if (!destino) {
        destino = { id: `b${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, nombre: texto, color: "grafito" };
        datos.lista.push(destino);
        guardar();
      }
      if (!libro.bibliotecas.includes(destino.id)) libro.bibliotecas.push(destino.id);
    }
    libro.estado = lectura.querySelector("input:checked")?.value || "";
    try { await biblioteca.guardar(libro); } catch { avisar("No se ha podido guardar la clasificación.", true); }
    pintar();
  }

  async function quitar(libro) {
    const si = await dialogo("Quitar de la biblioteca",
      [crear("p", `Se borrará «${libro.titulo}» de este navegador, con sus marcadores. El archivo original no se toca.`)],
      [["Cancelar", false], ["Quitar libro", true, "principal"]]);
    if (si) { await biblioteca.borrar(libro.id); pintar(); }
  }

  function ficha(libro) {
    const caja = crear("article", "", { class: "ficha" });
    const portada = boton("", () => abrir(libro.datos, libro), { class: "portada", "aria-label": `Leer ${libro.titulo}, de ${libro.autor}` });
    if (libro.portada && URL.createObjectURL) {
      const direccion = URL.createObjectURL(libro.portada);
      direcciones.push(direccion);
      portada.append(crear("img", "", { src: direccion, alt: "" }));
    } else portada.append(crear("span", libro.titulo));
    const etiquetas = crear("p", "", { class: "etiquetas" });
    etiquetas.append(crear("span", ESTADOS[estadoDe(libro)]));
    for (const b of datos.lista.filter((x) => (libro.bibliotecas || []).includes(x.id))) {
      const marca = crear("span");
      marca.append(punto(b.color), b.nombre);
      etiquetas.append(marca);
    }
    const texto = crear("div", "", { class: "texto-ficha" });
    const acciones = crear("div", "", { class: "acciones-ficha" });
    acciones.append(boton("Clasificar", () => clasificar(libro), { class: "discreto", "data-clasificar": "", "aria-label": `Clasificar ${libro.titulo}` }),
      boton("Quitar", () => quitar(libro), { class: "discreto", "aria-label": `Quitar ${libro.titulo}` }));
    texto.append(crear("h3", libro.titulo), crear("p", libro.autor),
      crear("progress", "", { max: "1", value: String(libro.progreso || 0), "aria-label": "Leído" }), etiquetas, acciones);
    caja.append(portada, texto);
    return caja;
  }

  function pintarFichas() {
    const visibles = seleccionar(libros, { biblioteca: elegida, estado: $("#filtroEstado").value, texto: $("#buscarLibro").value, orden: datos.orden });
    for (const d of direcciones) URL.revokeObjectURL?.(d);
    direcciones = [];
    $("#libros").dataset.vista = datos.vista;
    $("#libros").replaceChildren(...visibles.map(ficha));
    const vacio = libros.length > 0 && !visibles.length;
    $("#sinCoincidencias").hidden = !vacio;
    $("#sinCoincidencias").textContent = elegida && !libros.some((l) => (l.bibliotecas || []).includes(elegida))
      ? "Esta biblioteca está vacía. Ve a «Todos» y pulsa «Clasificar» en un libro para añadirlo."
      : "Ningún libro coincide. Prueba a quitar algún filtro.";
  }

  function pintarBibliotecas() {
    if (!datos.lista.some((b) => b.id === elegida)) elegida = "";
    const pestana = (id, nombre, color, total) => {
      const b = boton("", () => { elegida = id; pintarBibliotecas(); pintarFichas(); }, { "aria-pressed": String(elegida === id), "data-biblioteca": id });
      if (color) b.append(punto(color));
      b.append(nombre, crear("small", String(total)));
      return b;
    };
    $("#bibliotecas").replaceChildren(pestana("", "Todos", "", libros.length),
      ...datos.lista.map((b) => pestana(b.id, b.nombre, b.color, libros.filter((l) => (l.bibliotecas || []).includes(b.id)).length)),
      boton("＋ Nueva biblioteca", nueva, { class: "nueva", id: "nuevaBiblioteca" }));
    const actual = datos.lista.find((b) => b.id === elegida);
    $("#tituloEstante").textContent = actual?.nombre || "Tu biblioteca";
    $("#accionesBiblioteca").hidden = !actual;
    $("#accionesBiblioteca").replaceChildren(...(actual ? [
      boton("Editar biblioteca", async () => { if (await editar(actual)) pintar(); }, { class: "discreto" }),
      boton("Eliminar biblioteca", () => eliminar(actual), { class: "discreto" })] : []));
    $("#verComo").textContent = datos.vista === "lista" ? "▦ Ver portadas" : "☰ Ver lista";
  }

  async function pintar() {
    try { libros = await biblioteca.listar(); } catch { avisar("Este navegador no permite guardar la biblioteca.", true); }
    $("#organizar").hidden = !libros.length && !datos.lista.length;
    $("#sinLibros").hidden = libros.length > 0;
    pintarBibliotecas();
    pintarFichas();
  }

  $("#ordenLibros").replaceChildren(...Object.entries(ORDENES).map(([v, t]) => crear("option", t, { value: v })));
  $("#ordenLibros").value = datos.orden;
  $("#filtroEstado").replaceChildren(crear("option", "Todos", { value: "" }), ...Object.entries(ESTADOS).map(([v, t]) => crear("option", t, { value: v })));
  $("#buscarLibro").addEventListener("input", pintarFichas);
  $("#filtroEstado").addEventListener("change", pintarFichas);
  $("#ordenLibros").addEventListener("change", (e) => { datos.orden = e.target.value; guardar(); pintarFichas(); });
  $("#verComo").addEventListener("click", () => {
    datos.vista = datos.vista === "lista" ? "portadas" : "lista";
    guardar();
    pintarBibliotecas();
    pintarFichas();
  });

  return { pintar, nueva };
}
