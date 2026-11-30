/** Interpreta un EPUB: datos del libro, orden de capítulos, índice y contenido limpio. */
import { leerZip, ErrorLibro } from "./001-zip.js";

/** Resuelve una ruta relativa dentro del ZIP: ("OEBPS/texto/c1.xhtml", "../img/a.png#x"). */
export function resolver(base, relativa) {
  const url = new URL(relativa, new URL(base.split("/").map(encodeURIComponent).join("/"), "http://libro.invalid/"));
  return { ruta: decodeURIComponent(url.pathname.slice(1)), ancla: decodeURIComponent(url.hash.slice(1)), externa: url.host !== "libro.invalid" };
}

function xml(texto, tipo = "application/xml") {
  // Una marca BOM o líneas en blanco antes de <?xml invalidan el archivo: se quitan.
  const documento = new DOMParser().parseFromString(texto.slice(Math.max(0, texto.indexOf("<"))), tipo);
  if (documento.getElementsByTagName("parsererror").length) throw new ErrorLibro("El libro tiene un archivo mal formado.");
  return documento;
}
const todos = (nodo, nombre) => [...nodo.getElementsByTagNameNS("*", nombre)];
const primero = (nodo, nombre) => todos(nodo, nombre)[0];

/** Con DRM el texto está cifrado. Las fuentes ofuscadas sí se admiten (no se usan). */
async function comprobarDrm(zip) {
  const mensaje = "Este libro tiene protección anticopia (DRM) y no se puede abrir aquí. Usa la aplicación de la tienda donde lo compraste.";
  if (zip.existe("META-INF/rights.xml")) throw new ErrorLibro(mensaje);
  if (!zip.existe("META-INF/encryption.xml")) return;
  const cifrado = xml(await zip.texto("META-INF/encryption.xml"));
  const algoritmos = todos(cifrado, "EncryptionMethod").map((n) => n.getAttribute("Algorithm") || "");
  if (algoritmos.some((a) => !a.includes("obfuscation") && !a.includes("ns.adobe.com/pdf/enc"))) throw new ErrorLibro(mensaje);
}

export async function abrirEpub(buffer) {
  const zip = leerZip(buffer);
  if (!zip.existe("META-INF/container.xml")) throw new ErrorLibro("El archivo es un ZIP, pero no un libro EPUB.");
  await comprobarDrm(zip);
  const contenedor = xml(await zip.texto("META-INF/container.xml"));
  const rutaOpf = primero(contenedor, "rootfile")?.getAttribute("full-path");
  if (!rutaOpf) throw new ErrorLibro("El libro no indica dónde está su contenido.");
  const opf = xml(await zip.texto(rutaOpf));

  const manifiesto = new Map();
  for (const item of todos(opf, "item")) {
    manifiesto.set(item.getAttribute("id"), {
      ruta: resolver(rutaOpf, item.getAttribute("href") || "").ruta,
      tipo: item.getAttribute("media-type") || "",
      propiedades: (item.getAttribute("properties") || "").split(" ")
    });
  }
  const capitulos = todos(opf, "itemref")
    .map((r) => manifiesto.get(r.getAttribute("idref")))
    .filter((i) => i && zip.existe(i.ruta))
    .map((i) => ({ ruta: i.ruta }));
  if (!capitulos.length) throw new ErrorLibro("El libro no tiene capítulos que mostrar.");

  const dato = (nombre, defecto) => primero(opf, nombre)?.textContent.trim() || defecto;
  const items = [...manifiesto.values()];
  const idPortada = todos(opf, "meta").find((m) => m.getAttribute("name") === "cover")?.getAttribute("content");
  const portada = items.find((i) => i.propiedades.includes("cover-image")) || manifiesto.get(idPortada);

  const libro = {
    titulo: dato("title", "Sin título"),
    autor: dato("creator", "Autor desconocido"),
    idioma: dato("language", "es"),
    capitulos,
    portada: portada && zip.existe(portada.ruta) ? { bytes: await zip.bytes(portada.ruta), tipo: portada.tipo } : null,
    zip,
    tipos: new Map(items.map((i) => [i.ruta, i.tipo]))
  };
  libro.indice = await leerIndice(zip, opf, manifiesto, libro);
  return libro;
}

async function leerIndice(zip, opf, manifiesto, libro) {
  const items = [...manifiesto.values()];
  const entradas = [];
  const anadir = (base, href, titulo, nivel) => {
    const { ruta, ancla } = resolver(base, href);
    const capitulo = libro.capitulos.findIndex((c) => c.ruta === ruta);
    if (capitulo >= 0 && titulo) entradas.push({ titulo, capitulo, ancla, nivel });
  };
  try {
    const nav = items.find((i) => i.propiedades.includes("nav"));
    if (nav) {
      const documento = xml(await zip.texto(nav.ruta), "application/xhtml+xml");
      const navs = todos(documento, "nav");
      const toc = navs.find((n) => (n.getAttribute("epub:type") || "").includes("toc")) || navs[0];
      for (const enlace of toc ? todos(toc, "a") : []) {
        let nivel = -1;
        for (let n = enlace; n && n !== toc; n = n.parentElement) if (n.localName === "ol") nivel += 1;
        anadir(nav.ruta, enlace.getAttribute("href") || "", enlace.textContent.trim(), Math.max(0, nivel));
      }
    }
    const ncx = items.find((i) => i.tipo === "application/x-dtbncx+xml");
    if (!entradas.length && ncx) {
      for (const punto of todos(xml(await zip.texto(ncx.ruta)), "navPoint")) {
        let nivel = 0;
        for (let n = punto.parentElement; n && n.localName === "navPoint"; n = n.parentElement) nivel += 1;
        anadir(ncx.ruta, primero(punto, "content")?.getAttribute("src") || "", primero(punto, "text")?.textContent.trim(), nivel);
      }
    }
  } catch { /* un índice roto no impide leer: se genera uno básico */ }
  if (!entradas.length) {
    libro.capitulos.forEach((c, i) => entradas.push({ titulo: `Parte ${i + 1}`, capitulo: i, ancla: "", nivel: 0 }));
  }
  return entradas;
}

/* ---------- Limpieza del contenido ----------
   El libro es un archivo de fuera: solo pasan las etiquetas y atributos de la lista.
   Se crean elementos nuevos; nunca se copia el HTML tal cual. */
const PERMITIDAS = new Set(("p h1 h2 h3 h4 h5 h6 div span em strong i b u s small sub sup br hr blockquote ul ol li dl dt dd " +
  "a img figure figcaption table thead tbody tfoot tr th td caption pre code section article aside header footer nav cite q abbr ruby rt rp").split(" "));
const DESCARTADAS = new Set("script style iframe frame object embed form input button select textarea link meta base template audio video".split(" "));

export function limpiar(nodoOrigen, destino, contexto) {
  for (const hijo of nodoOrigen.childNodes) {
    if (hijo.nodeType === 3) { destino.append(document.createTextNode(hijo.nodeValue)); continue; }
    if (hijo.nodeType !== 1) continue;
    const nombre = hijo.localName.toLowerCase();
    if (DESCARTADAS.has(nombre)) continue;

    if (nombre === "image" || nombre === "img") {
      const fuente = hijo.getAttribute("src") || hijo.getAttribute("xlink:href") || hijo.getAttribute("href");
      const url = fuente ? contexto.imagen(resolver(contexto.base, fuente)) : "";
      if (url) {
        const imagen = document.createElement("img");
        imagen.setAttribute("src", url);
        imagen.setAttribute("alt", hijo.getAttribute("alt") || "Imagen del libro");
        destino.append(imagen);
      }
      continue;
    }
    if (!PERMITIDAS.has(nombre)) { limpiar(hijo, destino, contexto); continue; }

    const nuevo = document.createElement(nombre);
    for (const atributo of ["title", "lang", "colspan", "rowspan"]) {
      if (hijo.hasAttribute(atributo)) nuevo.setAttribute(atributo, hijo.getAttribute(atributo));
    }
    // El prefijo evita que un id del libro choque con los de la aplicación.
    if (hijo.getAttribute("id")) nuevo.setAttribute("id", `ep-${hijo.getAttribute("id")}`);
    if (nombre === "a" && hijo.getAttribute("href")) enlace(nuevo, hijo.getAttribute("href"), contexto);
    limpiar(hijo, nuevo, contexto);
    destino.append(nuevo);
  }
}

function enlace(elemento, href, contexto) {
  let destino;
  try { destino = resolver(contexto.base, href); } catch { return; }
  if (!destino.externa) {
    elemento.setAttribute("href", "#");
    elemento.dataset.ruta = destino.ruta;
    elemento.dataset.ancla = destino.ancla;
  } else if (href.startsWith("http://") || href.startsWith("https://")) {
    elemento.setAttribute("href", href);
    elemento.setAttribute("target", "_blank");
    elemento.setAttribute("rel", "noopener noreferrer");
  }
}

/** Devuelve el capítulo ya limpio dentro de un <div>, y las URL de imágenes creadas. */
export async function cargarCapitulo(libro, numero) {
  try {
    return await leerCapitulo(libro, numero);
  } catch (error) {
    // Un capítulo estropeado no impide leer los demás.
    const contenedor = document.createElement("div");
    const aviso = document.createElement("p");
    aviso.textContent = `Esta parte del libro no se puede mostrar. (${error.message})`;
    contenedor.append(aviso);
    return { contenedor, urls: [] };
  }
}

async function leerCapitulo(libro, numero) {
  const { ruta } = libro.capitulos[numero];
  const fuente = await libro.zip.texto(ruta);
  let documento = new DOMParser().parseFromString(fuente, "application/xhtml+xml");
  if (documento.getElementsByTagName("parsererror").length) documento = new DOMParser().parseFromString(fuente, "text/html");
  const cuerpo = primero(documento, "body") || documento.documentElement;

  // Las imágenes se leen antes, porque la limpieza no espera.
  const imagenes = new Map();
  for (const nodo of [...todos(cuerpo, "img"), ...todos(cuerpo, "image")]) {
    const src = nodo.getAttribute("src") || nodo.getAttribute("xlink:href") || nodo.getAttribute("href");
    if (!src) continue;
    const { ruta: rutaImagen, externa } = resolver(ruta, src);
    if (externa || imagenes.has(rutaImagen) || !libro.zip.existe(rutaImagen)) continue;
    const tipo = libro.tipos.get(rutaImagen) || "image/jpeg";
    try {
      imagenes.set(rutaImagen, URL.createObjectURL(new Blob([await libro.zip.bytes(rutaImagen)], { type: tipo })));
    } catch { /* sin esa imagen */ }
  }
  const contenedor = document.createElement("div");
  limpiar(cuerpo, contenedor, { base: ruta, imagen: (d) => (d.externa ? "" : imagenes.get(d.ruta) || "") });
  return { contenedor, urls: [...imagenes.values()] };
}
