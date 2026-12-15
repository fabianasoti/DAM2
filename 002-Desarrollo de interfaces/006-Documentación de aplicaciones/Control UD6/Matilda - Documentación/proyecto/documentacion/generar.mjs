/**
 * Genera la ayuda de Matilda desde los archivos Markdown de fuente/ (una sola fuente, varios formatos):
 *   ayuda/*.html            la ayuda navegable: índice, enlaces entre apartados y buscador
 *   ayuda/manual.html       todo el manual en una sola página, para imprimir o guardar como PDF
 *   ayuda/contextual.json   los textos que la aplicación muestra con «?» y F1
 *   ayuda/buscar.json       el índice del buscador
 * Uso: node generar.mjs
 * Se detiene si hay un enlace roto, una imagen sin texto alternativo o un salto de encabezados.
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync, cpSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Marked } from "marked";

const AQUI = dirname(fileURLToPath(import.meta.url));
const FUENTE = join(AQUI, "fuente");
const PLANTILLA = join(AQUI, "plantilla");
const SALIDA = join(AQUI, "..", "ayuda");
const AHORA = new Date();
const FECHA = new Intl.DateTimeFormat("es-ES", { dateStyle: "long" }).format(AHORA);

const errores = [];
const fallar = (mensaje) => errores.push(mensaje);

/** "Más fácil, más rápido" -> "mas-facil-mas-rapido": sin tildes ni símbolos. */
export function acortar(texto) {
  const limpio = [...texto.normalize("NFD")].filter((c) => c < "̀" || c > "ͯ").join("").toLowerCase();
  return limpio.split("").map((c) => ((c >= "a" && c <= "z") || (c >= "0" && c <= "9") ? c : "-")).join("").split("-").filter(Boolean).join("-");
}

/** Separa la cabecera (líneas «clave: valor» entre ---) del cuerpo de un archivo. */
export function separar(texto) {
  if (!texto.startsWith("---\n")) return { datos: {}, cuerpo: texto };
  const fin = texto.indexOf("\n---\n", 4);
  const datos = {};
  for (const linea of texto.slice(4, fin).split("\n")) {
    const p = linea.indexOf(":");
    if (p > 0) datos[linea.slice(0, p).trim()] = linea.slice(p + 1).trim();
  }
  return { datos, cuerpo: texto.slice(fin + 5) };
}

const escapar = (t) => String(t).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const textoPlano = (html) => html.split("<").map((parte, i) => (i === 0 ? parte : parte.slice(parte.indexOf(">") + 1))).join("")
  .replaceAll("&amp;", "&").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&#39;", "'");

/* ---------- Las páginas ---------- */
const nombres = readdirSync(FUENTE).filter((n) => n.endsWith(".md") && n[0] >= "0" && n[0] <= "9").sort();
const paginas = nombres.map((nombre, i) => {
  const { datos, cuerpo } = separar(readFileSync(join(FUENTE, nombre), "utf8"));
  const titulo = (cuerpo.split("\n").find((l) => l.startsWith("# ")) || `# ${nombre}`).slice(2).trim();
  const slug = i === 0 ? "inicio" : acortar(nombre.slice(nombre.indexOf("-") + 1, nombre.length - 3));
  return { nombre, slug, archivo: i === 0 ? "index.html" : `${slug}.html`, titulo, cuerpo, descripcion: datos.descripcion || "", anclas: new Set(), secciones: [] };
});
// Los enlaces pueden usar el nombre con número (02-manual.md), sin número (manual.md) o el HTML final.
const porNombre = new Map(paginas.flatMap((p) => [[p.nombre, p], [p.nombre.slice(p.nombre.indexOf("-") + 1), p], [p.archivo, p]]));
const enlacesPendientes = [];

/**
 * Convierte el Markdown de una página. Con `unico` los identificadores llevan el nombre de la página,
 * para que no se repitan cuando todas están juntas en manual.html.
 */
function renderizar(pagina, cuerpo, { unico = false, nivelInicial = 1, registrar = true } = {}) {
  let ultimoNivel = nivelInicial;
  const ids = new Set();
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const base = acortar(textoPlano(html)) || "seccion";
        if (depth > ultimoNivel + 1) fallar(`${pagina.nombre}: salto de encabezado de h${ultimoNivel} a h${depth} en «${textoPlano(html)}»`);
        ultimoNivel = depth;
        if (ids.has(base)) fallar(`${pagina.nombre}: encabezado repetido «${textoPlano(html)}»`);
        ids.add(base);
        const id = unico ? `${pagina.slug}--${base}` : base;
        if (registrar) {
          pagina.anclas.add(base);
          if (!unico && depth >= 2 && depth <= 3) pagina.secciones.push({ nivel: depth, id, titulo: textoPlano(html) });
        }
        const enlace = depth > 1 && !unico && registrar ? ` <a class="ancla" href="#${id}" aria-label="Enlace a esta sección">#</a>` : "";
        return `<h${depth} id="${id}">${html}${enlace}</h${depth}>\n`;
      },
      image({ href, title, text }) {
        if (!text || !text.trim()) fallar(`${pagina.nombre}: imagen sin texto alternativo (${href})`);
        if (!existsSync(join(FUENTE, href))) fallar(`${pagina.nombre}: no existe la imagen ${href}`);
        return `<figure><img src="${escapar(href)}" alt="${escapar(text)}" loading="lazy">${title ? `<figcaption>${escapar(title)}</figcaption>` : ""}</figure>`;
      },
      link({ href, title, tokens }) {
        const texto = this.parser.parseInline(tokens);
        let destino = href;
        const externo = href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("api/");
        if (href.startsWith("#")) {
          if (registrar) enlacesPendientes.push({ desde: pagina.nombre, pagina, ancla: href.slice(1) });
          destino = unico ? `#${pagina.slug}--${href.slice(1)}` : href;
        } else if (!externo) {
          const [archivo, ancla = ""] = href.split("#");
          const objetivo = porNombre.get(archivo);
          if (!objetivo) fallar(`${pagina.nombre}: enlace roto a ${href}`);
          else {
            if (ancla && registrar) enlacesPendientes.push({ desde: pagina.nombre, pagina: objetivo, ancla });
            destino = unico ? `#${objetivo.slug}${ancla ? `--${ancla}` : ""}` : `${objetivo.archivo}${ancla ? `#${ancla}` : ""}`;
          }
        }
        return `<a href="${escapar(destino)}"${title ? ` title="${escapar(title)}"` : ""}${href.startsWith("http") ? ' rel="noopener noreferrer"' : ""}>${texto}</a>`;
      }
    }
  });
  const html = marked.parse(cuerpo);
  // Las tablas anchas se pueden desplazar sin romper la página.
  return html.split("<table>").join('<div class="tabla" tabindex="0" role="region" aria-label="Tabla desplazable"><table>').split("</table>").join("</table></div>");
}

for (const p of paginas) p.html = renderizar(p, p.cuerpo);

/* ---------- Plantilla de página ---------- */
const menu = (actual) => `<ul>${paginas.map((p) => `<li><a href="${p.archivo}"${p === actual ? ' aria-current="page"' : ""}>${escapar(p.titulo)}</a></li>`).join("")}</ul>`;

function pagina(p, i) {
  const anterior = paginas[i - 1];
  const siguiente = paginas[i + 1];
  const indice = p.secciones.length ? `<nav class="indice" aria-labelledby="enEstaPagina"><h2 id="enEstaPagina">En esta página</h2><ul>${p.secciones.map((s) => `<li class="n${s.nivel}"><a href="#${s.id}">${escapar(s.titulo)}</a></li>`).join("")}</ul></nav>` : "";
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapar(p.titulo)} · Ayuda de Matilda</title>
<meta name="description" content="${escapar(p.descripcion)}">
<link rel="icon" href="favicon.svg">
<link rel="stylesheet" href="estilo.css">
<script src="buscar.js" defer></script>
</head>
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
<header class="cabecera">
  <a class="marca" href="index.html"><img src="favicon.svg" alt="" width="28" height="28"> Ayuda de Matilda</a>
  <form class="buscador" role="search" id="formBuscar"><label for="buscar">Buscar en la ayuda</label><input id="buscar" type="search" autocomplete="off" placeholder="Buscar: informe, copia, tarea…" aria-controls="resultados"></form>
  <a class="boton" href="../index.html">Volver a Matilda</a>
</header>
<div id="resultados" class="resultados" role="region" aria-label="Resultados de la búsqueda" aria-live="polite" hidden></div>
<div class="pagina">
  <nav class="menu" aria-label="Apartados de la ayuda">${menu(p)}<p class="extra"><a href="manual.html">Manual completo (para imprimir)</a><br><a href="manual.pdf">Manual en PDF</a><br><a href="api/index.html">Documentación del código</a></p></nav>
  <main id="contenido" tabindex="-1">
${p.html}
    <nav class="pasar" aria-label="Página anterior y siguiente">${anterior ? `<a href="${anterior.archivo}" rel="prev">← ${escapar(anterior.titulo)}</a>` : "<span></span>"}${siguiente ? `<a href="${siguiente.archivo}" rel="next">${escapar(siguiente.titulo)} →</a>` : ""}</nav>
  </main>
  ${indice}
</div>
<footer class="pie">Generado el ${FECHA} desde los archivos Markdown del proyecto.</footer>
</body>
</html>
`;
}

/* ---------- Manual en una sola página ---------- */
function manual() {
  const cuerpos = paginas.map((p) => `<section id="${p.slug}" class="capitulo">${renderizar(p, p.cuerpo, { unico: true, registrar: false })}</section>`).join("\n");
  const toc = `<nav aria-labelledby="contenidos"><h2 id="contenidos">Contenidos</h2><ol>${paginas.map((p) => `<li><a href="#${p.slug}">${escapar(p.titulo)}</a></li>`).join("")}</ol></nav>`;
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Manual de Matilda</title><link rel="stylesheet" href="estilo.css"><link rel="stylesheet" href="manual.css"></head>
<body class="manual"><main id="contenido"><header class="portada"><img src="favicon.svg" alt="" width="64" height="64"><h1>Manual de Matilda</h1><p>Usuario, referencia, tutorial, datos e instalación</p><p>${FECHA}</p></header>
${toc}
${cuerpos}
</main></body></html>
`;
}

/* ---------- Ayuda dentro de la aplicación ---------- */
function contextual() {
  const dir = join(FUENTE, "contextual");
  const pantallas = {};
  for (const nombre of readdirSync(dir).filter((n) => n.endsWith(".md")).sort()) {
    const { datos, cuerpo } = separar(readFileSync(join(dir, nombre), "utf8"));
    const lineas = cuerpo.split("\n");
    const titulo = (lineas.find((l) => l.startsWith("# ")) || "# Ayuda").slice(2).trim();
    const falso = { nombre: `contextual/${nombre}`, slug: nombre, anclas: new Set(), secciones: [] };
    const html = renderizar(falso, lineas.filter((l) => !l.startsWith("# ")).join("\n"), { nivelInicial: 2, registrar: false });
    if (datos.manual) {
      const [archivo, ancla = ""] = datos.manual.split("#");
      const objetivo = porNombre.get(archivo);
      if (!objetivo) fallar(`contextual/${nombre}: el manual ${datos.manual} no existe`);
      else if (ancla) enlacesPendientes.push({ desde: `contextual/${nombre}`, pagina: objetivo, ancla });
    }
    pantallas[nombre.slice(0, -3)] = { titulo, html, manual: datos.manual || "" };
  }
  const campos = {};
  const { cuerpo } = separar(readFileSync(join(FUENTE, "campos.md"), "utf8"));
  for (const bloque of cuerpo.split("\n## ").slice(1)) {
    const lineas = bloque.split("\n");
    const clave = lineas[0].trim();
    const valor = (nombre) => (lineas.find((l) => l.startsWith(`${nombre}:`)) || "").slice(nombre.length + 1).trim();
    campos[clave] = { titulo: valor("titulo"), texto: valor("texto") };
    if (!campos[clave].titulo || !campos[clave].texto) fallar(`campos.md: la entrada «${clave}» necesita titulo y texto`);
  }
  return { generado: AHORA.toISOString(), pantallas, campos };
}

/* ---------- Índice del buscador ---------- */
function indiceBusqueda() {
  const filas = [];
  for (const p of paginas) {
    const html = p.html;
    const puntos = [];
    for (let i = html.indexOf("<h"); i >= 0; i = html.indexOf("<h", i + 2)) {
      if (html[i + 2] === "2" || html[i + 2] === "3") puntos.push(i);
    }
    const trozos = [{ desde: 0, hasta: puntos[0] ?? html.length }, ...puntos.map((d, k) => ({ desde: d, hasta: puntos[k + 1] ?? html.length }))];
    for (const { desde, hasta } of trozos) {
      const trozo = html.slice(desde, hasta);
      const marca = trozo.indexOf('id="');
      const ancla = marca >= 0 && desde > 0 ? trozo.slice(marca + 4, trozo.indexOf('"', marca + 4)) : "";
      const titulo = desde > 0 ? textoPlano(trozo.slice(0, trozo.indexOf("</h"))).replace(" #", "").trim() : p.titulo;
      const texto = textoPlano(trozo).split("\n").join(" ").split(" ").filter(Boolean).join(" ");
      if (texto.length > 20) filas.push({ pagina: p.archivo, paginaTitulo: p.titulo, titulo, ancla, texto });
    }
  }
  return filas;
}

/* ---------- Construir ---------- */
const contenidoContextual = contextual();
for (const { desde, pagina: destino, ancla } of enlacesPendientes) {
  if (!destino.anclas.has(ancla)) fallar(`${desde}: el enlace a «#${ancla}» no existe en ${destino.nombre}`);
}
if (errores.length) {
  console.error(`\nNo se ha generado la ayuda: ${errores.length} problema(s)\n - ${errores.join("\n - ")}\n`);
  process.exit(1);
}

mkdirSync(SALIDA, { recursive: true });
for (const nombre of readdirSync(SALIDA)) if (nombre !== "api" && nombre !== "manual.pdf") rmSync(join(SALIDA, nombre), { recursive: true, force: true });
paginas.forEach((p, i) => writeFileSync(join(SALIDA, p.archivo), pagina(p, i)));
writeFileSync(join(SALIDA, "manual.html"), manual());
writeFileSync(join(SALIDA, "contextual.json"), JSON.stringify({ ...contenidoContextual, tutoriales: await tutoriales() }, null, 1));
writeFileSync(join(SALIDA, "buscar.json"), JSON.stringify(indiceBusqueda()));
for (const archivo of ["estilo.css", "manual.css", "buscar.js", "favicon.svg"]) cpSync(join(PLANTILLA, archivo), join(SALIDA, archivo));
cpSync(join(FUENTE, "img"), join(SALIDA, "img"), { recursive: true });

/** Los tutoriales interactivos viven en el código de la aplicación; aquí solo se leen sus nombres. */
async function tutoriales() {
  const modulo = await import(pathToFileURL(join(AQUI, "..", "js", "013-tutorial.js")).href);
  return Object.entries(modulo.TUTORIALES).map(([id, t]) => ({ id, titulo: t.titulo }));
}

console.log(`Ayuda generada: ${paginas.length} páginas, ${Object.keys(contenidoContextual.pantallas).length} pantallas con ayuda contextual y ${Object.keys(contenidoContextual.campos).length} campos.`);
