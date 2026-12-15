/**
 * Textos del generador de informes en español e inglés.
 * Los títulos de cada informe y de sus columnas los pone quien define el informe,
 * con la misma forma: { es: "…", en: "…" }.
 */
export const IDIOMAS = ["es", "en"];

const TEXTOS = {
  es: {
    numero: "N.º", generado: "Generado el {fecha}", pagina: "Página {n} de {total}", filtros: "Filtros",
    sinFiltros: "Sin filtros", todos: "Todos", desde: "Desde", hasta: "Hasta",
    subtotal: "Subtotal", total: "Total", recuento: "Recuento", lineas: "{n} líneas", linea: "1 línea",
    grupo: "{titulo}: {valor}", sinDatos: "No hay datos con estos filtros.",
    sugerencia: "Prueba a ampliar las fechas o a quitar algún filtro.", grafico: "Gráfico", si: "Sí", no: "No",
    hoja: "Hoja", informeCompleto: "Informe completo", horas: "h", minutos: "min"
  },
  en: {
    numero: "No.", generado: "Generated on {fecha}", pagina: "Page {n} of {total}", filtros: "Filters",
    sinFiltros: "No filters", todos: "All", desde: "From", hasta: "To",
    subtotal: "Subtotal", total: "Total", recuento: "Count", lineas: "{n} lines", linea: "1 line",
    grupo: "{titulo}: {valor}", sinDatos: "There is no data for these filters.",
    sugerencia: "Try a wider date range or remove a filter.", grafico: "Chart", si: "Yes", no: "No",
    hoja: "Sheet", informeCompleto: "Full report", horas: "h", minutos: "min"
  }
};

export function idiomaValido(idioma) {
  return IDIOMAS.includes(idioma) ? idioma : "es";
}

/** Texto de la interfaz del informe: t("pagina", "en", { n: 1, total: 3 }). */
export function t(clave, idioma = "es", variables = {}) {
  let texto = TEXTOS[idiomaValido(idioma)][clave] ?? TEXTOS.es[clave] ?? clave;
  for (const [nombre, valor] of Object.entries(variables)) texto = texto.split(`{${nombre}}`).join(String(valor));
  return texto;
}

/** Un texto que puede venir en un solo idioma o en los dos. */
export function texto(valor, idioma = "es") {
  if (valor && typeof valor === "object") return valor[idiomaValido(idioma)] ?? valor.es ?? "";
  return valor ?? "";
}

export function claves() {
  return { es: Object.keys(TEXTOS.es), en: Object.keys(TEXTOS.en) };
}
