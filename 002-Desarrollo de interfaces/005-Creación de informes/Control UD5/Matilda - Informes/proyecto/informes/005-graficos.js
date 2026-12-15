/**
 * Gráficos con Chart.js. La librería se carga aparte (lib/chart.umd.js) y se usa como global.
 * El mismo gráfico se ve en pantalla y se convierte en imagen para el PDF y el HTML.
 */
/* Colores suaves y apagados, para que el informe se vea sereno y se distinga también en blanco y negro. */
export const PALETA = ["#434D36", "#9A96C9", "#B5C27A", "#D9A9A2", "#6F7FA0", "#C9B36E", "#7F9B8F", "#B88FB0"];
const TINTA = "#363E2B";

/** Escribe el valor encima de cada barra, para que se lea también en papel y en blanco y negro. */
const PLUGIN_VALORES = {
  id: "valores",
  afterDatasetsDraw(grafico) {
    if (grafico.config.type !== "bar") return;
    const x = grafico.ctx;
    x.save();
    x.font = "600 16px Inter, sans-serif";
    x.textAlign = "center";
    x.fillStyle = grafico.options.plugins.title.color;
    grafico.getDatasetMeta(0).data.forEach((barra, i) => x.fillText(String(grafico.data.datasets[0].data[i]), barra.x, barra.y - 8));
    x.restore();
  }
};

export function configuracionGrafico(g, { tema = "claro" } = {}) {
  const tinta = tema === "oscuro" ? "#F1F1E7" : TINTA;
  const colores = g.valores.map((_, i) => PALETA[i % PALETA.length]);
  const letra = { family: "Inter, system-ui, sans-serif" };
  const base = { responsive: false, animation: false, devicePixelRatio: 2, layout: { padding: { top: 6, bottom: 6, left: 8, right: 8 } },
    plugins: { legend: { labels: { color: tinta, font: { ...letra, size: 16 } } },
      title: { display: true, text: g.titulo, color: tinta, font: { ...letra, size: 20, weight: "600" }, padding: { bottom: 16 } } } };
  if (g.tipo === "sectores") {
    return { type: "doughnut", data: { labels: g.etiquetas.map((e, i) => `${e} (${g.valores[i]})`), datasets: [{ data: g.valores, backgroundColor: colores, borderColor: "#fff", borderWidth: 3 }] },
      options: { ...base, cutout: "58%", plugins: { ...base.plugins, legend: { position: "bottom", labels: { color: tinta, font: { ...letra, size: 16 }, padding: 14, boxWidth: 18 } } } } };
  }
  const escalas = { x: { ticks: { color: tinta, font: { ...letra, size: 15 } }, grid: { display: false } },
    y: { beginAtZero: true, grace: "18%", ticks: { color: tinta, font: { ...letra, size: 15 }, precision: 0 }, grid: { color: "rgba(67,77,54,.15)" } } };
  if (g.tipo === "lineas") {
    return { type: "line", data: { labels: g.etiquetas, datasets: [{ data: g.valores, borderColor: PALETA[0], borderWidth: 3, backgroundColor: "rgba(67,77,54,.14)", fill: true, tension: .25, pointRadius: 4, pointBackgroundColor: PALETA[0] }] },
      options: { ...base, plugins: { ...base.plugins, legend: { display: false } }, scales: escalas } };
  }
  return { type: "bar", data: { labels: g.etiquetas, datasets: [{ data: g.valores, backgroundColor: colores, borderRadius: 8, maxBarThickness: 90 }] },
    options: { ...base, layout: { padding: { top: 28, bottom: 6, left: 8, right: 8 } }, plugins: { ...base.plugins, legend: { display: false } }, scales: escalas }, plugins: [PLUGIN_VALORES] };
}

/** Dibuja el gráfico en un <canvas> y lo devuelve. */
export function crearGrafico(g, { ancho = 640, alto = 340, tema = "claro", fondo = "" } = {}) {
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
export function graficoAImagen(g) {
  return crearGrafico(g, { ancho: 640, alto: 340, fondo: "#ffffff" }).toDataURL("image/png");
}

/** Una frase que describe el gráfico, para quien no pueda verlo. */
export function describirGrafico(g, idioma) {
  return `${g.titulo}: ${g.etiquetas.map((e, i) => `${e} ${g.valores[i]}`).join(", ")}`;
}
