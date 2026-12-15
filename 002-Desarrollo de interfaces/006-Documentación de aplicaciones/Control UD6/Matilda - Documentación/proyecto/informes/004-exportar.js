/** Exportaciones del informe a CSV, HTML y Excel. El PDF está en 006-pdf.js. */
import { t } from "./001-idiomas.js";
import { formatearFechaHora, formatearValor } from "./002-formato.js";

const secciones = (modelo) => (modelo.combinado ? modelo.secciones : [modelo]);
const escapar = (texto) => String(texto ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

/** Filas planas de un informe (para CSV y Excel): cabecera, líneas, subtotales y total. */
/**
 * Las filas de un informe como una tabla simple: cabecera, líneas, subtotales y total.
 * @param {object} modelo Informe construido (no combinado).
 * @returns {Array<Array>} Filas de celdas.
 */
export function tablaPlana(modelo) {
  const idioma = modelo.idioma;
  const cabecera = [t("numero", idioma), ...modelo.columnas.map((c) => c.titulo)];
  const filas = [cabecera];
  const filaTotal = (nombre, sumas, extra = "") => [nombre, ...modelo.columnas.map((c, i) => (i === 0 && extra ? extra : (c.campo in sumas ? sumas[c.campo] : "")))];
  for (const grupo of modelo.grupos) {
    if (modelo.agrupado) filas.push([`${modelo.tituloGrupo}: ${grupo.titulo}`]);
    for (const fila of grupo.filas) filas.push([fila.n, ...fila.valores]);
    if (modelo.agrupado) filas.push(filaTotal(`${t("subtotal", idioma)} (${grupo.recuento})`, grupo.subtotales));
  }
  filas.push(filaTotal(`${t("total", idioma)} (${modelo.recuento})`, modelo.totales));
  return filas;
}

/** CSV con punto y coma y BOM, para que Excel en español lo abra bien con las tildes. */
/**
 * Convierte un informe en texto CSV.
 * @param {object} modelo Informe construido con construirInforme o construirCombinado.
 * @returns {string} Texto CSV con punto y coma, separado por líneas \r\n y precedido de BOM.
 */
export function exportarCsv(modelo) {
  const celda = (v) => {
    const texto = String(v ?? "");
    return [";", '"', "\n"].some((c) => texto.includes(c)) ? `"${texto.replaceAll('"', '""')}"` : texto;
  };
  const bloques = secciones(modelo).filter((s) => !s.vacio).map((s) => {
    const linea = [s.titulo];
    const filtros = s.filtros.filter((f) => f.activo).map((f) => `${f.etiqueta}: ${f.valor}`).join(" | ");
    return [linea, ...(filtros ? [[filtros]] : []), ...tablaPlana(s)].map((fila) => fila.map(celda).join(";")).join("\r\n");
  });
  return `﻿${bloques.join("\r\n\r\n")}\r\n`;
}

const ESTILO_HTML = `body{font:14px/1.5 system-ui,sans-serif;color:#222;max-width:60rem;margin:2rem auto;padding:0 1rem}
h1{font-size:1.6rem;margin:0}h2{font-size:1.2rem;margin:1.5rem 0 .5rem}p{margin:.25rem 0}.meta{color:#555;font-size:.85rem}
table{border-collapse:collapse;width:100%;margin:.5rem 0}th,td{border:1px solid #bbb;padding:.3rem .5rem;text-align:left}
th{background:#eee}td.num,th.num{text-align:right}tr.subtotal td,tr.total td{font-weight:700;background:#f6f6f6}
tr.grupo td{background:#e8eef2;font-weight:700}figure{margin:1rem 0}img{max-width:100%}footer{margin-top:2rem;color:#555;font-size:.85rem}`;

function tablaHtml(modelo) {
  const idioma = modelo.idioma;
  const alinear = (c) => (c.tipo === "numero" || c.tipo === "minutos" || c.tipo === "porcentaje" ? ' class="num"' : "");
  const fila = (celdas, clase = "") => `<tr${clase ? ` class="${clase}"` : ""}>${celdas}</tr>`;
  const total = (sumas) => modelo.columnas.slice(modelo.spanEtiqueta - 1).map((c) => `<td${alinear(c)}>${c.campo in sumas ? escapar(formatear(sumas[c.campo], c, modelo)) : ""}</td>`).join("");
  const etiqueta = (texto) => `<td colspan="${modelo.spanEtiqueta}">${escapar(texto)}</td>`;
  const cuerpo = [];
  for (const grupo of modelo.grupos) {
    if (modelo.agrupado) cuerpo.push(fila(`<td colspan="${modelo.columnas.length + 1}">${escapar(modelo.tituloGrupo)}: ${escapar(grupo.titulo)}</td>`, "grupo"));
    for (const l of grupo.filas) cuerpo.push(fila(`<td class="num">${l.n}</td>${l.textos.map((x, i) => `<td${alinear(modelo.columnas[i])}>${escapar(x)}</td>`).join("")}`));
    if (modelo.agrupado) cuerpo.push(fila(`${etiqueta(`${t("subtotal", idioma)} (${grupo.recuento})`)}${total(grupo.subtotales)}`, "subtotal"));
  }
  cuerpo.push(fila(`${etiqueta(`${t("total", idioma)} (${modelo.recuento})`)}${total(modelo.totales)}`, "total"));
  return `<table><thead><tr><th class="num">${escapar(t("numero", idioma))}</th>${modelo.columnas.map((c) => `<th${alinear(c)}>${escapar(c.titulo)}</th>`).join("")}</tr></thead><tbody>${cuerpo.join("")}</tbody></table>`;
}

const formatear = (valor, columna, modelo) => formatearValor(valor, columna.tipo, modelo.idioma);

/** Documento HTML completo y autónomo. `imagenes[i]` es el gráfico de la sección i, en PNG (data URL). */
/**
 * Crea un documento HTML completo y autónomo del informe (estilos incluidos).
 * @param {object} modelo Informe construido.
 * @param {string[]} [imagenes] Un gráfico por sección, como data URL PNG.
 * @returns {string} El documento HTML.
 */
export function exportarHtml(modelo, imagenes = []) {
  const idioma = modelo.idioma;
  const cuerpo = secciones(modelo).map((s, i) => {
    if (s.vacio) return `<h2>${escapar(s.titulo)}</h2><p>${escapar(t("sinDatos", idioma))}</p>`;
    const filtros = s.filtros.map((f) => `${escapar(f.etiqueta)}: <strong>${escapar(f.valor)}</strong>`).join(" · ");
    const grafico = s.grafico && imagenes[i]
      ? `<figure><img src="${imagenes[i]}" alt="${escapar(`${t("grafico", idioma)}: ${s.grafico.titulo}. ${s.grafico.etiquetas.map((e, k) => `${e} ${s.grafico.valores[k]}`).join(", ")}`)}"><figcaption>${escapar(s.grafico.titulo)}</figcaption></figure>`
      : "";
    return `<section><h2>${escapar(s.titulo)}</h2><p class="meta">${filtros}</p>${tablaHtml(s)}${grafico}</section>`;
  }).join("");
  return `<!doctype html><html lang="${idioma}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapar(modelo.titulo)}</title><style>${ESTILO_HTML}</style></head><body><h1>${escapar(modelo.titulo)}</h1>${cuerpo}<footer>${escapar(t("generado", idioma, { fecha: formatearFechaHora(modelo.generado, idioma) }))}</footer></body></html>`;
}

/** Libro de Excel con una hoja por informe. `XLSX` es la librería SheetJS. */
/**
 * Crea un libro de Excel con una hoja por informe.
 * @param {object} modelo Informe construido.
 * @param {object} XLSX La librería SheetJS.
 * @returns {ArrayBuffer} El archivo .xlsx.
 */
export function exportarExcel(modelo, XLSX) {
  const libro = XLSX.utils.book_new();
  secciones(modelo).forEach((s, i) => {
    const filas = s.vacio ? [[s.titulo], [t("sinDatos", s.idioma)]] : [
      [s.titulo], [t("generado", s.idioma, { fecha: formatearFechaHora(s.generado, s.idioma) })],
      ...s.filtros.map((f) => [`${f.etiqueta}: ${f.valor}`]), [], ...tablaPlana(s)];
    const hoja = XLSX.utils.aoa_to_sheet(filas);
    hoja["!cols"] = [{ wch: 14 }, ...s.columnas.map((c) => ({ wch: Math.max(14, c.titulo.length + 4) }))];
    // Los nombres de hoja de Excel: 31 caracteres como máximo y sin : \ / ? * [ ]
    const nombre = [...`${i + 1}. ${s.titulo}`].filter((ch) => !":\\/?*[]".includes(ch)).join("").slice(0, 31);
    XLSX.utils.book_append_sheet(libro, hoja, nombre);
  });
  return XLSX.write(libro, { bookType: "xlsx", type: "array" });
}

/**
 * Descarga un archivo desde el navegador.
 * @param {Blob|string} contenido Lo que se guarda.
 * @param {string} nombre Nombre del archivo.
 * @param {string} [tipo] Tipo MIME, si el contenido es texto.
 */
export function descargar(contenido, nombre, tipo) {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(blob);
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 2000);
}

/** Nombre de archivo sin caracteres raros: "Actividad de concentración" -> "actividad-de-concentracion". */
export function nombreArchivo(titulo) {
  const limpio = [...titulo.normalize("NFD")].filter((c) => c < "̀" || c > "ͯ").join("").toLowerCase();
  return limpio.split("").map((c) => ((c >= "a" && c <= "z") || (c >= "0" && c <= "9") ? c : "-")).join("").split("-").filter(Boolean).join("-") || "informe";
}
