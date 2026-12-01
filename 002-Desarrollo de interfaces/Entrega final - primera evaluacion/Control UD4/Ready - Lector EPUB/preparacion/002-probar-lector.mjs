// Prueba el lector en un navegador simulado (sin medidas de pantalla). Uso: node 002-probar-lector.mjs <carpeta de jsdom>
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(`${process.argv[2]}/x.js`);
const { JSDOM } = require("jsdom");
const leer = (r) => readFileSync(new URL(`../proyecto/${r}`, import.meta.url));
const dom = new JSDOM(leer("index.html").toString(), { url: "http://localhost/" });
for (const n of ["window", "document", "HTMLElement", "Event", "KeyboardEvent", "localStorage", "DOMParser"]) globalThis[n] = dom.window[n];
const ejemplo = leer("libros/001-guia.epub");
globalThis.fetch = async () => new Response(new Uint8Array(ejemplo));
const st = setTimeout; globalThis.setTimeout = (f, ms) => st(f, Math.min(ms, 20)).unref();
const espera = () => new Promise((r) => st(r, 120));

let bien = 0, mal = 0;
const ok = (c, t) => { c ? bien++ : (mal++, console.log("FALLA:", t)); };
const $ = (s) => document.querySelector(s);
const tecla = (key, extra = {}, destino = document.body) => destino.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...extra }));

const zip = await import("../proyecto/js/001-zip.js");
const epub = await import("../proyecto/js/002-epub.js");
const pref = await import("../proyecto/js/003-preferencias.js");
const { progresoGlobal, posicionDe, simplificar } = await import("../proyecto/js/005-lector.js");
const buffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

/* ---------- Unidades ---------- */
const libro = await epub.abrirEpub(buffer(ejemplo));
ok(libro.titulo === "Leer a gusto" && libro.autor === "Fabiana Sotillo", "metadatos");
ok(libro.capitulos.length === 5 && libro.indice.length === 5 && libro.portada, "capítulos, índice y portada");
for (const [datos, texto, nombre] of [[new TextEncoder().encode("hola".repeat(20)).buffer, "no es un EPUB", "archivo que no es zip"]]) {
  try { await epub.abrirEpub(datos); ok(false, nombre); } catch (e) { ok(e instanceof zip.ErrorLibro && e.message.includes(texto), nombre); }
}
try { await epub.abrirEpub(new ArrayBuffer(0)); ok(false, "vacío"); } catch (e) { ok(e.message.includes("0 bytes"), "mensaje de archivo vacío"); }
try { await epub.abrirEpub(buffer(ejemplo).slice(0, 2000)); ok(false, "cortado"); } catch (e) { ok(e.message.includes("incompleto"), "mensaje de archivo cortado"); }
// Variantes de EPUB raras: solo si se indica su carpeta como segundo dato.
if (process.argv[3]) for (const nombre of ["prefijo", "bom", "mayusculas", "flujo", "sin-capitulo"]) {
  const v = await epub.abrirEpub(buffer(readFileSync(`${process.argv[3]}/${nombre}.epub`)));
  let texto = "";
  for (let i = 0; i < v.capitulos.length; i += 1) texto += (await epub.cargarCapitulo(v, i)).contenedor.textContent;
  ok(v.capitulos.length === 5 && texto.includes("Gracias por leer"), `abre la variante ${nombre}`);
}
ok(epub.resolver("OEBPS/t/c.xhtml", "../img/a%20b.png#x").ruta === "OEBPS/img/a b.png", "rutas internas");

const malo = new DOMParser().parseFromString('<body><script>alert(1)</script><p onclick="x()" style="color:red" id="menus">Hola <a href="javascript:alert(1)">mal</a> <a href="https://example.org">web</a></p><iframe src="x"></iframe><marquee>dentro</marquee></body>', "text/html");
const limpio = document.createElement("div");
epub.limpiar(malo.body, limpio, { base: "a/b.xhtml", imagen: () => "" });
const h = limpio.innerHTML;
ok(!h.includes("script") && !h.includes("onclick") && !h.includes("style") && !h.includes("iframe") && !h.includes("javascript"), "limpia código peligroso");
ok(h.includes('id="ep-menus"') && h.includes("dentro") && h.includes('rel="noopener noreferrer"'), "conserva texto y protege enlaces");

ok(pref.validar({ tamano: 500, fuente: "x", tinta: "rojo", guiones: "si" }).tamano === 40, "limita los rangos");
ok(pref.validar({ fuente: "x", tinta: "rojo" }).fuente === "literata", "ignora valores desconocidos");
ok(Math.round(pref.contraste("#000000", "#ffffff")) === 21 && pref.avisoContraste("#ffffff", "#bbbbbb").nivel === "mal", "contraste");
ok([pref.TEMAS, pref.TEMAS_OSCUROS].every((g) => Object.entries(g).filter(([k]) => k !== "propio").every(([, t]) => pref.contraste(t.fondo, t.tinta) >= 7)), "todos los temas llegan a AAA");
ok(pref.MUESTRAS.fondo.every((f) => pref.MUESTRAS.tinta.every((c) => pref.contraste(f, c) >= 7)) && pref.MUESTRAS.fondoOscuro.every((f) => pref.MUESTRAS.tintaOscuro.every((c) => pref.contraste(f, c) >= 7)), "cualquier mezcla de muestras se lee bien");
ok(progresoGlobal([100, 300], 1, 0.5) === 0.625 && posicionDe([100, 300], 0.625).capitulo === 1 && posicionDe([100, 300], 1).fraccion === 1, "progreso y su inverso");
ok(simplificar("Canción") === "cancion", "búsqueda sin tildes");

/* ---------- La aplicación ---------- */
await import("../proyecto/js/007-principal.js");
await espera();
ok($("#lectura").hidden && !$("#estante").hidden, "empieza en la biblioteca");
ok(document.querySelectorAll("#menus .menu").length === 5, "cinco menús");
ok($('.herramientas [data-hacer="indice"]').hidden && $('.herramientas [data-hacer="marcar"]').hidden, "sin libro no se ofrecen sus herramientas");
ok([...document.querySelectorAll("#menus .menu")].filter((m) => !m.hidden).map((m) => m.firstChild.textContent).join() === "Archivo,Ver,Ayuda", "sin libro solo los menús que sirven");
tecla("ArrowDown", {}, $("#menus button"));
ok($("#menus .desplegable").hidden === false, "el menú se abre con teclado");
tecla("Escape", {}, document.activeElement);
ok($("#menus .desplegable").hidden, "y se cierra con Escape");

$('.herramientas [data-hacer="aspecto"]').click();
ok(!$("#panelAspecto").hidden && !$("#tabApp").hidden && $("#tabColor").hidden, "configuración disponible sin libro, por pestañas");
ok(document.documentElement.style.getPropertyValue("--bg") === "#F3F1EC", "color de la aplicación por defecto: Ivory");
const blanco = document.querySelector("[name=tono][value=blanco]"); blanco.checked = true; blanco.dispatchEvent(new Event("input", { bubbles: true }));
ok(document.documentElement.style.getPropertyValue("--bg") === "#FFFFFF", "cambia el color de la aplicación a blanco");
tecla("Escape");
$('#menus [data-accion="aspecto"]').click();
ok(!$("#panelAspecto").hidden, "también se abre desde Archivo");
$('[data-tab="color"]').click();
ok(!$("#tabColor").hidden && !$("#muestraLectura").hidden && $("#muestraLectura").style.background !== "", "pestaña con vista previa");
tecla("ArrowRight", {}, $('[data-tab="color"]'));
ok(!$("#tabTexto").hidden, "las pestañas se recorren con flechas");
tecla("Escape");
$('[data-hacer="ejemplo"]').click(); await espera(); await espera();
ok(!$("#lectura").hidden && $("#hoja").textContent.includes("Este libro es corto"), "abre el ejemplo");
ok($("#hoja img")?.getAttribute("src").startsWith("blob:"), "muestra imágenes");
ok($("#indice").children.length === 5 && !$('[data-hacer="indice"]').disabled, "índice y controles activos");
tecla("ArrowRight"); await espera();
ok($("#hoja").textContent.includes("No hay una letra perfecta"), "la flecha pasa al capítulo siguiente");
ok($("#donde").textContent === "La letra y el espacio" && Number($("#barraProgreso").value) > 0, "progreso");
tecla("m"); await espera();
ok($("#marcadores").textContent.includes("La letra y el espacio"), "marcador");
const botonMarcar = $('.herramientas [data-hacer="marcar"]');
ok(botonMarcar.getAttribute("aria-pressed") === "true", "el botón se ilumina en la página marcada");
botonMarcar.click();
ok(botonMarcar.getAttribute("aria-pressed") === "false" && $("#marcadores").textContent.includes("No hay"), "pulsar otra vez la desmarca");
botonMarcar.click();
ok($("#marcadores").children.length === 1, "vuelve a marcar sin duplicar");
const parrafo = $("#hoja p");
const rango = document.createRange();
rango.setStart(parrafo.firstChild, 0); rango.setEnd(parrafo.firstChild, 15);
window.getSelection().removeAllRanges(); window.getSelection().addRange(rango);
tecla("s");
ok($("#hoja mark.subrayado")?.textContent === parrafo.textContent.slice(0, 15) && $("#subrayados").textContent.includes("«"), "subraya y lo lista aparte");
const otro = document.createRange();
otro.setStart($("#hoja mark").firstChild, 5); otro.setEnd($("#hoja p").lastChild, 10);
window.getSelection().removeAllRanges(); window.getSelection().addRange(otro);
$('#burbuja [data-color="rosa"]').click();
ok($("#subrayados").children.length === 1 && [...document.querySelectorAll("#hoja mark")].map((m) => m.textContent).join("") === $("#hoja p").textContent.slice(0, 25), "dos subrayados que se pisan se unen");
$("#barraProgreso").value = "1000"; $("#barraProgreso").dispatchEvent(new Event("change")); await espera();
ok($("#donde").textContent === "Para terminar" && $("#cuanto").textContent.includes("100 %"), "la barra salta por el libro");
$('#hoja a[data-ruta]').click(); await espera();
ok($("#donde").textContent === "Antes de empezar", "enlaces internos");

tecla("f", { ctrlKey: true });
$("#formBuscar [name=termino]").value = "sepia";
$("#formBuscar").dispatchEvent(new Event("submit", { cancelable: true }));
ok($("#resultados").children.length === 1, "busca en todo el libro");
$("#resultados button").click(); await espera();
ok($("#hoja .hallazgo")?.textContent.includes("sepia"), "va al resultado y lo señala");
$("#formBuscar [name=termino]").value = "zzzz"; $("#formBuscar").dispatchEvent(new Event("submit", { cancelable: true }));
ok($("#recuento").textContent.includes("No aparece"), "mensaje sin resultados");

tecla("+");
ok(JSON.parse(localStorage.getItem("ready.ajustes")).tamano === 20, "agranda y recuerda");
const f = $("#formAspecto").elements;
ok(document.querySelectorAll("#listaTemas .circulo").length === 12 && $("#listaFuentes .ejemplo").style.fontFamily.includes("Literata"), "temas con muestra y letras con ejemplo");
$('[data-muestras="fondo"] [data-tono="#F9E4EA"]').click();
ok(f.namedItem("tema").value === "propio" && $("#lectura").style.getPropertyValue("--hoja-fondo") === "#F9E4EA", "mezcla un color pastel");
ok(document.documentElement.dataset.oscuro === "no", "por defecto no es oscuro");
tecla("o");
ok(document.documentElement.dataset.oscuro === "si" && $("#lectura").style.getPropertyValue("--hoja-fondo") === "#2B2D31" && $("#listaTemas").hidden, "modo oscuro con sus temas");
tecla("o");
ok($("#lectura").style.getPropertyValue("--hoja-fondo") === "#F9E4EA", "al volver recupera el claro");
$("#perfiles button:nth-child(3)").click();
ok($("#lectura").style.getPropertyValue("--hoja-letras") === "0.06em" && f.namedItem("fuente").value === "atkinson", "perfil de más espaciado");
f.namedItem("modo").value = "scroll"; [...document.querySelectorAll("[name=modo]")].find((r) => r.checked).dispatchEvent(new Event("input", { bubbles: true }));
ok($("#visor").dataset.modo === "scroll" && !$('[data-hacer="automatico"]').disabled, "modo desplazamiento");
$('[data-hacer="aspecto"]').click();
ok(!$("#panelAspecto").hidden && $('[data-hacer="aspecto"]').getAttribute("aria-pressed") === "true", "panel de aspecto");
tecla("Escape");
ok($("#panelAspecto").hidden, "Escape cierra paneles");

$("#visor").dispatchEvent(new dom.window.MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
ok($(".contextual") !== null, "menú contextual");
tecla("Escape", {}, document.activeElement);

$('[data-hacer="estante"]').click(); await espera();
ok($("#libros").children.length === 1 && $("#sinLibros").hidden, "el libro queda en la biblioteca");
$("#libros .portada").click(); await espera(); await espera();
ok($("#marcadores").textContent.includes("La letra"), "al reabrir conserva marcadores");
ok([...document.querySelectorAll("#menus .menu")].every((m) => !m.hidden), "con libro, todos los menús");
tecla("ArrowRight", { shiftKey: true }); await espera();
ok($("#subrayados").children.length === 1, "conserva subrayados");
await Promise.resolve();
// Animación: se simula animate() para comprobar el sentido
globalThis.cancelAnimationFrame = () => {};
const porPaginas = document.querySelector('[name=modo][value=paginas]'); porPaginas.checked = true; porPaginas.dispatchEvent(new Event("input", { bubbles: true }));
const visor = $("#visor"); const movimientos = []; const prototipo = dom.window.HTMLElement.prototype;
prototipo.animate = function (pasos) { const a = {}; movimientos.push({ quien: this.id || this.className, pasos, a }); return a; };
document.querySelector('.pasar[data-hacer="siguiente"]').click(); await espera();
ok(movimientos[0]?.quien === "visor" && movimientos[0].pasos[0].transform === "translateX(100%)" && movimientos[1].pasos[1].transform === "translateX(-100%)", "al avanzar, la página nueva entra por la derecha");
movimientos.length = 0;
document.querySelector('.pasar[data-hacer="anterior"]').click(); await espera();
ok(movimientos[0]?.pasos[0].transform === "translateX(-100%)", "al retroceder entra por la izquierda");
movimientos.at(-1).a.onfinish();
ok(!document.querySelector(".volante"), "no quedan hojas sueltas");
delete prototipo.animate;

const archivo = $("#archivo");
Object.defineProperty(archivo, "files", { value: [{ name: "foto.png" }], configurable: true });
archivo.dispatchEvent(new Event("change"));
ok($("#aviso").classList.contains("error") && $("#aviso").textContent.includes("no es un EPUB"), "error claro con otro archivo");
ok(pref.tiempoRestante(135, "horas") === "quedan 2 h 15 min" && pref.tiempoRestante(135, "min") === "quedan 135 min" && pref.tiempoRestante(0, "min") === "terminado", "formatos de tiempo");
const casilla = (nombre, valor) => { const c = document.querySelector(`[name=${nombre}]`); c.checked = valor; c.dispatchEvent(new Event("input", { bubbles: true })); };
casilla("verPagina", false); casilla("verTiempo", false); await espera();
ok($("#cuanto").textContent.endsWith("% del libro") && !$("#cuanto").textContent.includes("Página"), "solo porcentaje");
ok($("[name=formatoTiempo]").disabled, "sin tiempo no se elige formato");
casilla("verPorcentaje", false); casilla("verPagina", true); await espera();
ok($("#cuanto").textContent.startsWith("Página") && !$("#cuanto").textContent.includes("%"), "solo página");
$("#inicioApp").click(); await espera();
ok(!$("#estante").hidden && $("#lectura").hidden, "el nombre vuelve al inicio");
/* ---------- Bibliotecas propias ---------- */
const estante = await import("../proyecto/js/008-estante.js");
const muestra = [{ titulo: "Árbol", autor: "Zoe", progreso: 0, abierto: 1, bibliotecas: ["a"] }, { titulo: "Barco", autor: "Ana", progreso: 0.5, abierto: 2 },
  { titulo: "Casa", autor: "Eva", progreso: 1, abierto: 3, estado: "pendiente" }];
const titulos = (opciones) => estante.seleccionar([...muestra], opciones).map((l) => l.titulo).join();
ok(titulos({}) === "Casa,Barco,Árbol" && titulos({ orden: "titulo" }) === "Árbol,Barco,Casa" && titulos({ orden: "autor" }) === "Barco,Casa,Árbol", "ordena");
ok(titulos({ biblioteca: "a" }) === "Árbol" && titulos({ texto: "arbol" }) === "Árbol" && titulos({ estado: "leyendo" }) === "Barco", "filtra por biblioteca, texto y lectura");
ok(estante.estadoDe(muestra[2]) === "pendiente" && estante.estadoDe({ progreso: 1 }) === "terminado", "lo elegido manda sobre lo deducido");
ok(estante.validar({ lista: [{ id: "x", nombre: " " }, { id: "y", nombre: "Ok", color: "url(x)" }], orden: "z" }).lista[0].color === "grafito", "revisa lo guardado");
const enDialogo = (texto) => [...document.querySelectorAll("dialog button")].find((b) => b.textContent === texto).click();
$("#nuevaBiblioteca").click(); await espera();
$("dialog .campo").value = "Verano"; $('dialog [value="salvia"]').checked = true; enDialogo("Crear"); await espera();
ok($("#tituloEstante").textContent === "Verano" && $("#libros").children.length === 0 && $("#sinCoincidencias").textContent.includes("vacía"), "crea una biblioteca");
$('[data-biblioteca=""]').click(); $("[data-clasificar]").click(); await espera();
$("dialog [name=en]").checked = true; $('dialog [name=estado][value="terminado"]').checked = true;
$("dialog .campo").value = "Favoritos"; enDialogo("Guardar"); await espera();
ok($(".etiquetas").textContent === "TerminadoVeranoFavoritos", "clasifica un libro, creando otra al vuelo");
const verano = [...document.querySelectorAll("#bibliotecas button")].find((b) => b.textContent.startsWith("Verano"));
ok(verano.textContent === "Verano1", "cuenta sus libros"); verano.click();
ok($("#libros").children.length === 1 && !$("#accionesBiblioteca").hidden, "la muestra al entrar");
$("#filtroEstado").value = "leyendo"; $("#filtroEstado").dispatchEvent(new Event("change"));
ok($("#libros").children.length === 0 && !$("#sinCoincidencias").hidden, "aviso si nada coincide");
$("#filtroEstado").value = ""; $("#filtroEstado").dispatchEvent(new Event("change"));
$("#verComo").click(); ok($("#libros").dataset.vista === "lista" && JSON.parse(localStorage.getItem("ready.bibliotecas")).vista === "lista", "vista en lista, recordada");
[...document.querySelectorAll("#accionesBiblioteca button")][1].click(); await espera(); enDialogo("Eliminar biblioteca"); await espera();
ok($("#tituloEstante").textContent === "Tu biblioteca" && $("#libros").children.length === 1, "eliminar la biblioteca no borra libros");
/* ---------- Varios libros a la vez ---------- */
ok($("#filtroEstado").options[0].textContent === "Todos" && archivo.multiple, "filtro «Todos» y selección múltiple");
const almacen = await import("../proyecto/js/004-biblioteca.js");
for (const l of await almacen.listar()) await almacen.borrar(l.id);
const falso = (name, datos) => ({ name, arrayBuffer: async () => datos });
Object.defineProperty(archivo, "files", { value: [falso("a.epub", buffer(ejemplo)), falso("copia.epub", buffer(ejemplo)), falso("roto.epub", new ArrayBuffer(0))], configurable: true });
archivo.dispatchEvent(new Event("change")); await espera(); await espera(); await espera();
ok($("#aviso").textContent.startsWith("1 libro añadido. 1 ya estaba. No he podido añadir: roto.epub."), "resume lo añadido y lo que falla");
ok($("#libros").children.length === 1 && $("#lectura").hidden && $("#cargando").hidden, "los guarda sin abrirlos");
console.log(`${bien}/${bien + mal} correctas`);
process.exit(mal ? 1 : 0);
