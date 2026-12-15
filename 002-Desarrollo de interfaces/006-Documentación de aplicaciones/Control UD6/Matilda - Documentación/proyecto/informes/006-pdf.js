/**
 * PDF con pdfmake. `definicionPdf` solo construye la descripción del documento (se puede
 * probar sin navegador); `generarPdf` la convierte en archivo.
 */
import { t } from "./001-idiomas.js";
import { formatearFechaHora, formatearValor } from "./002-formato.js";
import { graficoAImagen } from "./005-graficos.js";

const ES_NUMERICA = (c) => c.tipo === "numero" || c.tipo === "minutos" || c.tipo === "porcentaje";
const COLOR_TINTA = "#224653";
const COLOR_RESALTE = "#C73871";

function bloqueSeccion(s, imagen, titulo) {
  const idioma = s.idioma;
  const bloque = [{ text: s.titulo, style: titulo ? "titulo" : "subtitulo", margin: [0, titulo ? 0 : 14, 0, 4] }];
  if (s.descripcion) bloque.push({ text: s.descripcion, color: "#555555", margin: [0, 0, 0, 4] });
  bloque.push({ text: `${t("filtros", idioma)}: ${s.filtros.length ? s.filtros.map((f) => `${f.etiqueta} ${f.valor}`).join(" · ") : t("sinFiltros", idioma)}`, style: "meta", margin: [0, 0, 0, 8] });

  if (s.vacio) {
    bloque.push({ text: t("sinDatos", idioma), bold: true }, { text: t("sugerencia", idioma), color: "#555555" });
    return bloque;
  }

  const cabecera = [{ text: t("numero", idioma), style: "cabeceraTabla", alignment: "right" },
    ...s.columnas.map((c) => ({ text: c.titulo, style: "cabeceraTabla", alignment: ES_NUMERICA(c) ? "right" : "left" }))];
  // La etiqueta ocupa las columnas de texto anteriores a la primera suma (colSpan); las demás celdas de esa zona quedan vacías.
  const filaSuma = (nombre, sumas, clase) => [{ text: nombre, style: clase, colSpan: s.spanEtiqueta },
    ...Array.from({ length: s.spanEtiqueta - 1 }, () => ({})),
    ...s.columnas.slice(s.spanEtiqueta - 1).map((c) => ({ text: c.campo in sumas ? formatearValor(sumas[c.campo], c.tipo, idioma) : "", style: clase, alignment: "right" }))];
  const cuerpo = [cabecera];
  for (const grupo of s.grupos) {
    if (s.agrupado) cuerpo.push([{ text: `${s.tituloGrupo}: ${grupo.titulo}`, colSpan: s.columnas.length + 1, style: "grupo" }, ...s.columnas.map(() => ({}))]);
    for (const l of grupo.filas) {
      cuerpo.push([{ text: String(l.n), alignment: "right", color: "#777777" },
        ...l.textos.map((x, i) => ({ text: x, alignment: ES_NUMERICA(s.columnas[i]) ? "right" : "left" }))]);
    }
    if (s.agrupado) cuerpo.push(filaSuma(`${t("subtotal", idioma)} (${grupo.recuento})`, grupo.subtotales, "subtotalTabla"));
  }
  cuerpo.push(filaSuma(`${t("total", idioma)} (${s.recuento})`, s.totales, "totalTabla"));

  bloque.push({ table: { headerRows: 1, widths: [22, ...s.columnas.map((c) => (ES_NUMERICA(c) ? 66 : "*"))], body: cuerpo },
    layout: { hLineColor: () => "#D5DCDF", vLineColor: () => "#D5DCDF", hLineWidth: () => 0.5, vLineWidth: () => 0.5,
      fillColor: (fila) => (fila === 0 ? COLOR_TINTA : null), paddingTop: () => 2, paddingBottom: () => 2 },
    fontSize: 9 });
  if (s.grafico && imagen) bloque.push({ image: imagen, width: 340, alignment: "center", margin: [0, 10, 0, 0], alt: `${s.grafico.titulo}` });
  return bloque;
}

/** `imagenes[i]` es el gráfico (data URL) de la sección i. */
export function definicionPdf(modelo, imagenes = []) {
  const idioma = modelo.idioma;
  const lista = modelo.combinado ? modelo.secciones : [modelo];
  const contenido = [];
  if (modelo.combinado) {
    contenido.push({ text: modelo.titulo, style: "titulo" });
    if (modelo.descripcion) contenido.push({ text: modelo.descripcion, color: "#555555" });
  }
  lista.forEach((s, i) => {
    const seccion = bloqueSeccion(s, imagenes[i], !modelo.combinado);
    // Cada subinforme empieza en página nueva.
    if (modelo.combinado && i > 0) seccion[0] = { ...seccion[0], pageBreak: "before" };
    contenido.push(...seccion);
  });
  return {
    info: { title: modelo.titulo, author: "Matilda", subject: modelo.titulo },
    pageSize: "A4", pageMargins: [40, 56, 40, 52], defaultStyle: { fontSize: 10, color: COLOR_TINTA },
    header: (pagina) => ({ columns: [{ text: "Matilda", bold: true, color: COLOR_RESALTE }, { text: modelo.titulo, alignment: "right", color: "#777777" }],
      margin: [40, 24, 40, 0], fontSize: 9 }),
    footer: (pagina, total) => ({ columns: [{ text: t("generado", idioma, { fecha: formatearFechaHora(modelo.generado, idioma) }), color: "#777777" },
      { text: t("pagina", idioma, { n: pagina, total }), alignment: "right", color: "#777777" }], margin: [40, 0, 40, 0], fontSize: 8 }),
    styles: {
      titulo: { fontSize: 20, bold: true, color: COLOR_TINTA }, subtitulo: { fontSize: 15, bold: true, color: COLOR_TINTA },
      meta: { fontSize: 9, color: "#555555" }, cabeceraTabla: { bold: true, color: "#FFFFFF" },
      grupo: { bold: true, fillColor: "#E8EEF2" }, subtotalTabla: { bold: true, fillColor: "#F3F5F6" }, totalTabla: { bold: true, fillColor: "#F7E3EC" }
    },
    content: contenido
  };
}

/** Devuelve una promesa con el PDF como Blob. */
/**
 * Genera el PDF de un informe con pdfmake.
 * @param {object} modelo Informe construido (simple o combinado).
 * @returns {Promise<Blob>} El PDF.
 */
export async function generarPdf(modelo) {
  const lista = modelo.combinado ? modelo.secciones : [modelo];
  const imagenes = lista.map((s) => (s.grafico && !s.vacio ? graficoAImagen(s.grafico) : null));
  return globalThis.pdfMake.createPdf(definicionPdf(modelo, imagenes)).getBlob();
}
