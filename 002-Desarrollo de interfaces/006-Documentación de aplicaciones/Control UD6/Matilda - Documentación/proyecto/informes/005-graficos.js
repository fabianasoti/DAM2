/**
 * Gráficos con Chart.js. La librería se carga aparte (lib/chart.umd.js) y se usa como global.
 * El mismo gráfico se ve en pantalla y se convierte en imagen para el PDF y el HTML.
 */
export const PALETA = ["#C73871", "#40654A", "#1F6F8B", "#C4A524", "#6D4A9C", "#ED9F77", "#86915D", "#DCA3B9"];

/** Escribe el valor encima de cada barra, para que se lea también en papel y en blanco y negro. */
const PLUGIN_VALORES = {
  id: "valores",
  afterDatasetsDraw(grafico) {
    if (grafico.config.type !== "bar") return;
    const x = grafico.ctx;
    x.save();
    x.font = "600 12px sans-serif";
    x.textAlign = "center";
    x.fillStyle = grafico.options.plugins.title.color;
    grafico.getDatasetMeta(0).data.forEach((barra, i) => x.fillText(String(grafico.data.datasets[0].data[i]), barra.x, barra.y - 6));
    x.restore();
  }
};

export function configuracionGrafico(g, { tema = "claro" } = {}) {
  const tinta = tema === "oscuro" ? "#F1F0EA" : "#224653";
  const colores = g.valores.map((_, i) => PALETA[i % PALETA.length]);
  const base = { responsive: false, animation: false, devicePixelRatio: 2, plugins: { legend: { labels: { color: tinta } }, title: { display: true, text: g.titulo, color: tinta } } };
  if (g.tipo === "sectores") {
    return { type: "doughnut", data: { labels: g.etiquetas.map((e, i) => `${e} (${g.valores[i]})`), datasets: [{ data: g.valores, backgroundColor: colores, borderColor: "#fff", borderWidth: 2 }] },
      options: { ...base, plugins: { ...base.plugins, legend: { position: "right", labels: { color: tinta } } } } };
  }
  const escalas = { x: { ticks: { color: tinta }, grid: { display: false } }, y: { beginAtZero: true, ticks: { color: tinta }, grid: { color: "rgba(128,128,128,.25)" } } };
  if (g.tipo === "lineas") {
    return { type: "line", data: { labels: g.etiquetas, datasets: [{ data: g.valores, borderColor: PALETA[0], backgroundColor: "rgba(199,56,113,.18)", fill: true, tension: .25, pointRadius: 3 }] },
      options: { ...base, plugins: { ...base.plugins, legend: { display: false } }, scales: escalas } };
  }
  return { type: "bar", data: { labels: g.etiquetas, datasets: [{ data: g.valores, backgroundColor: colores, borderRadius: 6 }] },
    options: { ...base, layout: { padding: { top: 14 } }, plugins: { ...base.plugins, legend: { display: false } }, scales: escalas }, plugins: [PLUGIN_VALORES] };
}

/** Dibuja el gráfico en un <canvas> y lo devuelve. */
/**
 * Dibuja un gráfico en un canvas con Chart.js.
 * @param {{tipo: string, titulo: string, etiquetas: string[], valores: number[]}} g Datos del gráfico (modelo.grafico).
 * @param {object} [opciones] Tamaño en píxeles, tema "claro" u "oscuro" y color de fondo.
 * @returns {HTMLCanvasElement} El lienzo ya dibujado.
 */
export function crearGrafico(g, { ancho = 720, alto = 360, tema = "claro", fondo = "" } = {}) {
  const Chart = globalThis.Chart;
  if (!Chart) throw new Error("Chart.js no está cargado");
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  const configuracion = configuracionGrafico(g, { tema });
  if (fondo) configuracion.plugins = [...(configuracion.plugins || []), { id: "fondo", beforeDraw(c) { const x = c.ctx; x.save(); x.fillStyle = fondo; x.fillRect(0, 0, c.width, c.height); x.restore(); } }];
  new Chart(lienzo, configuracion);
  return lienzo;
}

/** Imagen PNG (data URL) con fondo blanco, para el PDF y el HTML descargado. */
/**
 * Convierte un gráfico en una imagen PNG con fondo blanco, para el PDF y el HTML descargado.
 * @param {object} g Datos del gráfico (modelo.grafico).
 * @returns {string} Data URL de la imagen.
 */
export function graficoAImagen(g) {
  return crearGrafico(g, { ancho: 720, alto: 360, fondo: "#ffffff" }).toDataURL("image/png");
}

/** Una frase que describe el gráfico, para quien no pueda verlo. */
export function describirGrafico(g, idioma) {
  return `${g.titulo}: ${g.etiquetas.map((e, i) => `${e} ${g.valores[i]}`).join(", ")}`;
}
