/** Pliego: generador de informes. Un solo punto de entrada. */
export { IDIOMAS, t, texto, idiomaValido, claves } from "./001-idiomas.js";
export { formatearFecha, formatearFechaHora, formatearMinutos, formatearNumero, formatearValor } from "./002-formato.js";
export { construirInforme, construirCombinado, opcionesFiltro, etiquetaValor, esVacio } from "./003-modelo.js";
export { tablaPlana, exportarCsv, exportarHtml, exportarExcel, descargar, nombreArchivo } from "./004-exportar.js";
export { PALETA, configuracionGrafico, crearGrafico, graficoAImagen, describirGrafico } from "./005-graficos.js";
export { definicionPdf, generarPdf } from "./006-pdf.js";
export { dibujarInforme, dibujarFiltros } from "./007-vista.js";
