/**
 * Comprueba que la documentación y la aplicación dicen lo mismo:
 *  - cada pantalla (data-vista) tiene su ayuda contextual y su apartado en la referencia;
 *  - cada campo con data-ayuda (y cada filtro de informe) tiene su explicación, y no sobran explicaciones;
 *  - los tutoriales iluminan elementos que existen;
 *  - el diccionario de datos nombra todos los campos que se guardan;
 *  - las páginas generadas tienen idioma, un solo h1 y las imágenes con texto alternativo.
 * Uso: npm run comprobar   (después de npm run docs)
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

const AQUI = dirname(fileURLToPath(import.meta.url));
const PROYECTO = join(AQUI, "..");
const AYUDA = join(PROYECTO, "ayuda");
const leer = (...ruta) => readFileSync(join(...ruta), "utf8");

const dom = new JSDOM(leer(PROYECTO, "index.html"), { url: "http://localhost/" });
for (const n of ["window", "document", "HTMLElement", "customElements", "CustomEvent", "Event", "localStorage", "sessionStorage"]) globalThis[n] = dom.window[n];
const doc = dom.window.document;

let bien = 0;
const fallos = [];
const comprobar = (condicion, texto) => { if (condicion) bien += 1; else fallos.push(texto); };

if (!existsSync(join(AYUDA, "contextual.json"))) { console.error("Falta ayuda/contextual.json: ejecuta antes «npm run docs»."); process.exit(1); }
const contextual = JSON.parse(leer(AYUDA, "contextual.json"));
const campos = readFileSync(join(AQUI, "fuente", "campos.md"), "utf8");
const referencia = leer(AQUI, "fuente", "03-referencia.md");

/* ---------- Pantallas ---------- */
const vistas = [...doc.querySelectorAll("[data-vista]")].map((s) => s.dataset.vista);
for (const vista of vistas) {
  comprobar(contextual.pantallas[vista]?.html?.length > 40, `La pantalla «${vista}» no tiene ayuda contextual (fuente/contextual/${vista}.md)`);
  comprobar(Boolean(contextual.pantallas[vista]?.manual), `La ayuda de «${vista}» no enlaza con el manual`);
}
for (const clave of Object.keys(contextual.pantallas)) comprobar(vistas.includes(clave), `Hay ayuda para «${clave}», pero esa pantalla no existe`);

/* ---------- Campos ---------- */
const usados = new Set([...doc.querySelectorAll("[data-ayuda]")].map((e) => e.dataset.ayuda));
const definiciones = leer(PROYECTO, "js", "010-definiciones-informes.js");
for (const bloque of definiciones.split('ayuda: "').slice(1)) usados.add(bloque.slice(0, bloque.indexOf('"')));
for (const clave of usados) comprobar(Boolean(contextual.campos[clave]), `El campo «${clave}» se usa en la aplicación pero no tiene explicación en campos.md`);
for (const clave of Object.keys(contextual.campos)) comprobar(usados.has(clave), `campos.md explica «${clave}», pero ningún campo lo usa`);

/* ---------- Tutoriales ---------- */
const { TUTORIALES } = await import(pathToFileURL(join(PROYECTO, "js", "013-tutorial.js")).href);
for (const [id, tutorial] of Object.entries(TUTORIALES)) {
  tutorial.pasos.forEach((paso, i) => {
    comprobar(doc.querySelector(paso.selector) !== null, `Tutorial «${id}», paso ${i + 1}: no existe «${paso.selector}»`);
    comprobar(!paso.vista || vistas.includes(paso.vista), `Tutorial «${id}», paso ${i + 1}: la pantalla «${paso.vista}» no existe`);
  });
}
comprobar(contextual.tutoriales.length === Object.keys(TUTORIALES).length, "La ayuda no lista todos los tutoriales");

/* ---------- Diccionario de datos ---------- */
const diccionario = leer(AQUI, "fuente", "05-datos.md");
const datos = await import(pathToFileURL(join(PROYECTO, "js", "001-datos.js")).href);
const muestra = await import(pathToFileURL(join(PROYECTO, "js", "008-muestra.js")).href);
const MAPAS = new Set(["plazos", "tiempo", "logros"]); // claves que son datos (ids, días), no campos
function recorrer(valor, ruta) {
  if (Array.isArray(valor)) { for (const x of valor.slice(0, 3)) recorrer(x, ruta); return; }
  if (!valor || typeof valor !== "object") return;
  for (const [clave, hijo] of Object.entries(valor)) {
    comprobar(diccionario.includes(`\`${clave}\``), `El diccionario no explica el campo «${ruta ? `${ruta}.` : ""}${clave}»`);
    if (!MAPAS.has(clave)) recorrer(hijo, `${ruta ? `${ruta}.` : ""}${clave}`);
  }
}
recorrer(datos.estadoInicial(), "");
recorrer(muestra.datosDeMuestra("Ana", "2026-12-01"), "");
comprobar(leer(PROYECTO, "js", "001-datos.js").includes('"matilda.v1"') && diccionario.includes("matilda.v1"), "La clave de almacenamiento matilda.v1 no coincide con el código");
comprobar(leer(PROYECTO, "js", "005-principal.js").includes('"matilda.dentro"') && diccionario.includes("matilda.dentro"), "La clave de sesión matilda.dentro no coincide con el código");
for (const logro of datos.LOGROS) comprobar(diccionario.includes(`\`${logro.id}\``), `El diccionario no nombra el logro «${logro.id}»`);

/* ---------- Referencia ---------- */
for (const nombre of ["Hoy", "Tareas", "Agenda", "Enfoque", "Biblioteca", "Informes", "Mi camino", "Ajustes"]) comprobar(referencia.includes(`## ${nombre}`), `La referencia no tiene el apartado «${nombre}»`);
for (const logro of datos.LOGROS) comprobar(referencia.includes(logro.nombre), `La referencia no nombra la insignia «${logro.nombre}»`);

/* ---------- Instalación ---------- */
const instalacion = leer(AQUI, "fuente", "06-instalacion.md");
for (const archivo of readdirSync(join(PROYECTO, "lib")).filter((n) => n.endsWith(".js"))) comprobar(instalacion.includes(archivo), `La instalación no cita lib/${archivo}`);

/* ---------- Páginas generadas ---------- */
for (const nombre of readdirSync(AYUDA).filter((n) => n.endsWith(".html"))) {
  const pagina = new JSDOM(leer(AYUDA, nombre)).window.document;
  comprobar(pagina.documentElement.lang === "es", `${nombre}: falta lang="es"`);
  if (nombre !== "manual.html") comprobar(pagina.querySelectorAll("h1").length === 1, `${nombre}: debe tener un solo h1`);
  // Las imágenes del contenido (figure) necesitan texto alternativo; el logotipo es decorativo y lleva alt="" a propósito.
  comprobar([...pagina.querySelectorAll("figure img")].every((i) => i.getAttribute("alt")?.trim()), `${nombre}: hay imágenes sin texto alternativo`);
  comprobar(pagina.querySelector("title")?.textContent.length > 3, `${nombre}: sin título`);
}
comprobar(JSON.parse(leer(AYUDA, "buscar.json")).length > 30, "El índice del buscador tiene muy pocas entradas");
comprobar(existsSync(join(AYUDA, "api", "index.html")), "Falta la documentación del código (npm run api)");

/* ---------- Contraste de la ayuda (WCAG: 4,5:1 como mínimo para texto normal) ---------- */
function luz(color) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const css = leer(AQUI, "plantilla", "estilo.css");
const bloques = [css.slice(css.indexOf(":root"), css.indexOf("}", css.indexOf(":root"))), css.slice(css.indexOf(":root", css.indexOf("prefers-color-scheme")), css.indexOf("}", css.indexOf(":root", css.indexOf("prefers-color-scheme"))))];
for (const [nombre, bloque] of [["claro", bloques[0]], ["oscuro", bloques[1]]]) {
  const v = Object.fromEntries(bloque.slice(bloque.indexOf("{") + 1).split(";").map((x) => x.split(":").map((s) => s.trim())).filter((p) => p.length === 2));
  for (const [texto, fondo] of [["--texto", "--bg"], ["--texto", "--surface"], ["--suave", "--bg"], ["--enlace", "--bg"], ["--enlace", "--surface"], ["--texto", "--acento-suave"], ["--acento", "--bg"]]) {
    const valor = contraste(v[texto], v[fondo]);
    comprobar(valor >= 4.5, `Contraste ${nombre} insuficiente: ${texto} sobre ${fondo} = ${valor.toFixed(2)}:1`);
  }
}

console.log(`${bien} comprobaciones correctas${fallos.length ? `, ${fallos.length} fallos:` : "."}`);
for (const f of fallos) console.log(` - ${f}`);
process.exit(fallos.length ? 1 : 0);
