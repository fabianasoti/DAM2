/** Pruebas unitarias del generador de informes (carpeta informes/) y de los informes de Matilda. */
import { construirInforme, construirCombinado, esVacio, t, claves, formatearMinutos, formatearFecha, tablaPlana, exportarCsv,
  exportarHtml, exportarExcel, nombreArchivo, definicionPdf, dibujarInforme } from "../informes/index.js";
import { ACTIVIDAD, TAREAS, DIARIO, COMPLETO } from "../js/010-definiciones-informes.js";
import { datosDeMuestra } from "../js/008-muestra.js";
import { normalizar } from "../js/001-datos.js";

export const pruebasInformes = [];
const prueba = (grupo, nombre, funcion) => pruebasInformes.push({ grupo, nombre, funcion });

function igual(real, esperado) {
  const a = JSON.stringify(real);
  const b = JSON.stringify(esperado);
  if (a !== b) throw new Error(`se esperaba ${b} y llegó ${a}`);
}

const HOY = "2026-12-01";
const AHORA = new Date(2026, 11, 1, 10, 30);
const datos = () => datosDeMuestra("Ana", HOY);
const total = (estado) => estado.sesiones.reduce((a, s) => a + Math.round(s.segundos / 60), 0);

/* ---------- Idiomas y formatos ---------- */
prueba("Idiomas", "español e inglés tienen los mismos textos", () => {
  const { es, en } = claves();
  igual([...es].sort(), [...en].sort());
});
prueba("Idiomas", "los textos admiten variables y un idioma raro cae en español", () => {
  igual([t("pagina", "en", { n: 2, total: 5 }), t("pagina", "fr", { n: 2, total: 5 })], ["Page 2 of 5", "Página 2 de 5"]);
});
prueba("Formato", "minutos, fechas y nombres de archivo", () => {
  igual([formatearMinutos(85, "es"), formatearMinutos(5, "en"), formatearFecha("2026-12-01", "es"), nombreArchivo("Actividad de concentración")],
    ["1 h 25 min", "5 min", "01/12/2026", "actividad-de-concentracion"]);
});

/* ---------- Informe de actividad ---------- */
prueba("Actividad", "sin filtros salen todos los bloques, numerados y agrupados por área", () => {
  const e = datos();
  const m = construirInforme(ACTIVIDAD, e, {}, "es", AHORA);
  igual([m.recuento, m.totales.minutos, m.vacio], [e.sesiones.length, total(e), false]);
  igual(m.grupos.flatMap((g) => g.filas.map((f) => f.n)), Array.from({ length: m.recuento }, (_, i) => i + 1));
  igual(m.grupos.map((g) => g.titulo), ["Estudios", "Proyecto personal", "Trabajo"]);
});
prueba("Actividad", "los subtotales suman el total general", () => {
  const m = construirInforme(ACTIVIDAD, datos(), {}, "es", AHORA);
  igual(m.grupos.reduce((a, g) => a + g.subtotales.minutos, 0), m.totales.minutos);
  igual(m.grupos.reduce((a, g) => a + g.recuento, 0), m.recuento);
});
prueba("Actividad", "el filtro de área deja solo esa área", () => {
  const m = construirInforme(ACTIVIDAD, datos(), { area: "Trabajo" }, "es", AHORA);
  igual([m.grupos.length, m.grupos[0].titulo, m.filtros.find((f) => f.id === "area").valor], [1, "Trabajo", "Trabajo"]);
});
prueba("Actividad", "el filtro de fechas incluye los dos extremos", () => {
  const m = construirInforme(ACTIVIDAD, datos(), { fechas: { desde: "2026-11-30", hasta: "2026-12-01" } }, "es", AHORA);
  igual(m.grupos.flatMap((g) => g.filas.map((f) => f.datos.dia)).every((d) => d >= "2026-11-30" && d <= "2026-12-01"), true);
  igual(m.recuento > 0, true);
});
prueba("Actividad", "un filtro sin resultados da un informe vacío, sin gráfico", () => {
  const m = construirInforme(ACTIVIDAD, datos(), { fechas: { desde: "2030-01-01", hasta: "" } }, "es", AHORA);
  igual([m.vacio, m.recuento, m.grafico, esVacio(m)], [true, 0, null, true]);
});
prueba("Actividad", "el gráfico sale de los mismos datos que la tabla", () => {
  const m = construirInforme(ACTIVIDAD, datos(), {}, "es", AHORA);
  igual([m.grafico.tipo, m.grafico.etiquetas, m.grafico.valores], ["barras", m.grupos.map((g) => g.titulo), m.grupos.map((g) => g.subtotales.minutos)]);
});
prueba("Actividad", "en inglés cambian títulos, columnas y métodos", () => {
  const m = construirInforme(ACTIVIDAD, datos(), {}, "en", AHORA);
  igual([m.titulo, m.columnas.map((c) => c.titulo), m.grupos[0].filas[0].textos[2]], ["Focus activity", ["Date", "Task", "Method", "Minutes"], m.grupos[0].filas[0].textos[2]]);
  igual(["Pomodoro", "52 / 17", "Deep block", "Flowtime", "Custom"].includes(m.grupos[0].filas[0].textos[2]), true);
});

prueba("Actividad", "con una sola área el gráfico pasa a mostrar el tiempo por día", () => {
  const m = construirInforme(ACTIVIDAD, datos(), { area: "Trabajo" }, "es", AHORA);
  igual([m.grafico.tipo, m.grafico.titulo, m.grafico.etiquetas.length > 1], ["barras", "Minutos de concentración por día", true]);
});

/* ---------- Informe de tareas y diario ---------- */
prueba("Tareas", "agrupa por estado en orden y calcula si van en plazo", () => {
  const m = construirInforme(TAREAS, datos(), {}, "es", AHORA);
  igual(m.grupos.map((g) => g.titulo), ["Por hacer", "En curso", "Hecho"]);
  const hechas = m.grupos[2].filas.map((f) => f.datos.plazo);
  igual(hechas.includes("enPlazo") && hechas.includes("tarde"), true);
  igual(m.grafico.tipo === "sectores" && m.grafico.valores.reduce((a, b) => a + b, 0) === m.recuento, true);
});
prueba("Tareas", "el filtro de estado muestra su nombre, no su clave", () => {
  const m = construirInforme(TAREAS, datos(), { estado: "hecho" }, "es", AHORA);
  igual([m.filtros.find((f) => f.id === "estado").valor, m.grupos.length], ["Hecho", 1]);
});
prueba("Tareas", "con un solo estado no sale un anillo entero: se desglosa por plazo", () => {
  const m = construirInforme(TAREAS, datos(), { estado: "hecho" }, "es", AHORA);
  igual([m.grafico.tipo, m.grafico.titulo, m.grafico.etiquetas.length > 1], ["barras", "Tareas por plazo", true]);
});
prueba("Gráficos", "un sector o una línea con un solo punto se convierte en barras", () => {
  const solo = { ...TAREAS, grafico: { tipo: "sectores", por: "grupo", valor: "cuenta", titulo: "x" } };
  const m = construirInforme(solo, datos(), { estado: "hecho", area: "Proyecto personal" }, "es", AHORA);
  igual([m.grafico.etiquetas.length, m.grafico.tipo], [1, "barras"]);
});
prueba("Diario", "agrupa por semana y suma tiempos y tareas", () => {
  const e = datos();
  const m = construirInforme(DIARIO, e, {}, "es", AHORA);
  igual(m.grupos.every((g) => g.clave === g.filas[0].datos.semana), true);
  igual(m.totales.hechas, e.tareas.filter((x) => x.completada).length);
  igual(m.grafico.tipo, "lineas");
});

/* ---------- Informe completo (subinformes) ---------- */
prueba("Completo", "reúne tres informes con los mismos filtros", () => {
  const m = construirCombinado(COMPLETO, datos(), { fechas: { desde: "2026-11-25", hasta: "" } }, "es", AHORA);
  igual([m.combinado, m.secciones.map((s) => s.id), esVacio(m)], [true, ["actividad", "tareas", "diario"], false]);
  const vacio = construirCombinado(COMPLETO, datos(), { fechas: { desde: "2031-01-01", hasta: "" } }, "es", AHORA);
  igual(esVacio(vacio), true);
});

/* ---------- Exportaciones ---------- */
prueba("CSV", "lleva BOM, punto y coma, cabecera, subtotales y total", () => {
  const csv = exportarCsv(construirInforme(ACTIVIDAD, datos(), {}, "es", AHORA));
  const lineas = csv.split("\r\n");
  igual([csv.startsWith("﻿Actividad de concentración"), lineas.some((l) => l.startsWith("N.º;Fecha;Tarea;")), lineas.some((l) => l.startsWith("Subtotal")), lineas.some((l) => l.startsWith("Total ("))], [true, true, true, true]);
});
prueba("CSV", "las comillas y los puntos y coma se protegen", () => {
  const e = datos();
  e.tareas[0].titulo = 'Leer "el tema"; y resumir';
  const csv = exportarCsv(construirInforme(TAREAS, e, {}, "es", AHORA));
  igual(csv.includes('"Leer ""el tema""; y resumir"'), true);
});
prueba("HTML", "es un documento completo y escapa lo que viene de los datos", () => {
  const e = datos();
  e.tareas[0].titulo = "<img src=x onerror=alert(1)>";
  const html = exportarHtml(construirInforme(TAREAS, e, {}, "es", AHORA), []);
  igual([html.startsWith("<!doctype html>"), html.includes("<img src=x"), html.includes("&lt;img src=x onerror=alert(1)&gt;"), html.includes('lang="es"')], [true, false, true, true]);
});
prueba("Excel", "genera un libro con una hoja por informe y los datos dentro", () => {
  const XLSX = globalThis.XLSX;
  const m = construirCombinado(COMPLETO, datos(), {}, "es", AHORA);
  const libro = XLSX.read(exportarExcel(m, XLSX), { type: "array" });
  igual(libro.SheetNames.length, 3);
  const hoja = XLSX.utils.sheet_to_json(libro.Sheets[libro.SheetNames[0]], { header: 1 });
  igual(hoja.some((fila) => fila[0] === "N.º"), true);
  igual(hoja.flat().some((c) => String(c).includes("Estudios")), true);
});
prueba("Excel", "los nombres de hoja respetan los límites de Excel", () => {
  const XLSX = globalThis.XLSX;
  const m = construirInforme(ACTIVIDAD, datos(), {}, "es", AHORA);
  m.titulo = "Un título muy largo: con [caracteres] / prohibidos * y más de treinta y uno";
  const libro = XLSX.read(exportarExcel(m, XLSX), { type: "array" });
  igual(libro.SheetNames[0].length <= 31 && ![..."[]:*/\\?"].some((c) => libro.SheetNames[0].includes(c)), true);
});

/* ---------- PDF (la descripción del documento) ---------- */
prueba("PDF", "el pie lleva la fecha y «Página X de Y», y la cabecera el título", () => {
  const m = construirInforme(ACTIVIDAD, datos(), {}, "es", AHORA);
  const d = definicionPdf(m, ["data:image/png;base64,AAAA"]);
  igual(d.footer(2, 5).columns[1].text, "Página 2 de 5");
  igual(d.footer(1, 1).columns[0].text.startsWith("Generado el "), true);
  igual(d.header(1).columns[1].text, "Actividad de concentración");
});
prueba("PDF", "la tabla tiene cabecera, subtotales por grupo y total", () => {
  const m = construirInforme(ACTIVIDAD, datos(), {}, "es", AHORA);
  const tabla = definicionPdf(m).content.find((c) => c.table).table;
  const primeras = tabla.body.map((f) => f[0].text);
  igual([tabla.headerRows, primeras[0], primeras.filter((x) => x.startsWith("Subtotal")).length, primeras.at(-1).startsWith("Total")], [1, "N.º", m.grupos.length, true]);
});
prueba("PDF", "el gráfico entra como imagen y cada subinforme empieza en página nueva", () => {
  const m = construirCombinado(COMPLETO, datos(), {}, "es", AHORA);
  const d = definicionPdf(m, ["a", "b", "c"]);
  igual(d.content.filter((c) => c.image).length, 3);
  igual(d.content.filter((c) => c.pageBreak === "before").length, 2);
});
prueba("PDF", "un informe vacío explica qué pasa en lugar de dejar una tabla en blanco", () => {
  const m = construirInforme(ACTIVIDAD, datos(), { area: "Inexistente" }, "en", AHORA);
  const textos = definicionPdf(m).content.map((c) => c.text);
  igual([m.vacio, textos.includes("There is no data for these filters."), definicionPdf(m).content.some((c) => c.table)], [true, true, false]);
});

/* ---------- Datos antiguos ---------- */
prueba("Datos", "una paleta de una versión anterior se sustituye por la de ahora", () => {
  igual([normalizar({ ajustes: { paleta: "foxglove" } }).ajustes.paleta, normalizar({ ajustes: { paleta: "lavanda" } }).ajustes.paleta], ["bosque", "lavanda"]);
});

/* ---------- Vista previa paginada ---------- */
prueba("Vista", "un informe largo se parte en páginas numeradas que repiten los encabezados", () => {
  // jsdom no mide nada: se simula que cada fila ocupa 60 px y que a cada página le caben 400.
  const alto = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
  const cliente = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
  const previo = globalThis.Chart;
  Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get() { return this.classList.contains("informe-cuerpo") ? this.querySelectorAll("tr").length * 60 + this.querySelectorAll("figure").length * 200 + this.querySelectorAll("p").length * 20 : 0; } });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get() { return this.classList.contains("informe-cuerpo") ? 400 : 0; } });
  globalThis.Chart = class { constructor() {} };
  try {
    const m = construirInforme(ACTIVIDAD, datos(), {}, "es", AHORA);
    const contenedor = dibujarInforme(m);
    const hojas = [...contenedor.querySelectorAll(".informe-hoja")];
    igual(hojas.length > 1, true);
    igual(hojas.map((h) => h.querySelector(".informe-pagina").textContent), hojas.map((_, i) => `Página ${i + 1} de ${hojas.length}`));
    igual(hojas.every((h) => h.querySelector("footer") && (!h.querySelector("tbody") || h.querySelector("thead"))), true);
    // todas las líneas están, una sola vez, y el total aparece al final
    igual(contenedor.querySelectorAll("tbody tr:not(.grupo):not(.subtotal):not(.total)").length, m.recuento);
    igual(hojas.filter((h) => h.querySelector("tbody")).at(-1).querySelector("tr.total") !== null, true); // la última página con tabla acaba con el total
    igual(document.querySelector(".informe-medida"), null);
    // un informe combinado: cada subinforme empieza en una página
    const c = dibujarInforme(construirCombinado(COMPLETO, datos(), {}, "es", AHORA));
    igual([...c.querySelectorAll(".informe-hoja")].length >= 3, true);
  } finally {
    if (alto) Object.defineProperty(HTMLElement.prototype, "scrollHeight", alto); else delete HTMLElement.prototype.scrollHeight;
    if (cliente) Object.defineProperty(HTMLElement.prototype, "clientHeight", cliente); else delete HTMLElement.prototype.clientHeight;
    globalThis.Chart = previo;
  }
});

export function ejecutarInformes() {
  return pruebasInformes.map(({ grupo, nombre, funcion }) => {
    try { funcion(); return { grupo, nombre, bien: true }; } catch (error) { return { grupo, nombre, bien: false, error: error.message }; }
  });
}
