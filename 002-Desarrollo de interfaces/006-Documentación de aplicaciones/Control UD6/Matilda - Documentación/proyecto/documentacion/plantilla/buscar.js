/** Buscador de la ayuda: busca en el índice generado (buscar.json) sin servidor. */
(() => {
  const campo = document.querySelector("#buscar");
  const caja = document.querySelector("#resultados");
  if (!campo || !caja) return;
  let indice = null;

  const limpiar = (texto) => [...texto.normalize("NFD")].filter((c) => c < "̀" || c > "ͯ").join("").toLowerCase();
  const escapar = (t) => t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

  async function cargar() {
    if (indice) return indice;
    try {
      indice = (await (await fetch("buscar.json")).json()).map((f) => ({ ...f, minuscula: limpiar(`${f.titulo} ${f.texto}`), titulo_: limpiar(f.titulo) }));
    } catch {
      indice = [];
    }
    return indice;
  }

  /** Cada palabra suma si aparece; en el título suma más. Han de aparecer todas. */
  function buscar(consulta) {
    const palabras = limpiar(consulta).split(" ").filter((p) => p.length > 1);
    if (!palabras.length) return [];
    return indice.map((f) => {
      let puntos = 0;
      for (const p of palabras) {
        if (!f.minuscula.includes(p)) return null;
        puntos += (f.titulo_.includes(p) ? 8 : 0) + f.minuscula.split(p).length - 1;
      }
      return { f, puntos, palabras };
    }).filter(Boolean).sort((a, b) => b.puntos - a.puntos).slice(0, 8);
  }

  function fragmento(texto, palabras) {
    const baja = limpiar(texto);
    const donde = Math.max(0, Math.min(...palabras.map((p) => (baja.indexOf(p) < 0 ? 1e9 : baja.indexOf(p)))) - 40);
    let corte = escapar(texto.slice(donde, donde + 150));
    for (const p of palabras) {
      const i = limpiar(corte).indexOf(p);
      if (i >= 0) corte = `${corte.slice(0, i)}<mark>${corte.slice(i, i + p.length)}</mark>${corte.slice(i + p.length)}`;
    }
    return `${donde > 0 ? "…" : ""}${corte}…`;
  }

  async function mostrar() {
    const consulta = campo.value.trim();
    if (consulta.length < 2) { caja.hidden = true; return; }
    await cargar();
    const resultados = buscar(consulta);
    caja.hidden = false;
    caja.innerHTML = resultados.length
      ? `<p class="solo">${resultados.length} resultados</p><ul>${resultados.map(({ f, palabras }) => `<li><a href="${f.pagina}${f.ancla ? `#${f.ancla}` : ""}"><strong>${escapar(f.titulo)}</strong><small>${escapar(f.paginaTitulo)}</small>${fragmento(f.texto, palabras)}</a></li>`).join("")}</ul>`
      : `<p style="padding:.5rem .75rem">No he encontrado nada para «${escapar(consulta)}». Prueba con otra palabra o con menos palabras.</p>`;
  }

  campo.addEventListener("input", mostrar);
  campo.addEventListener("focus", () => { cargar(); });
  document.querySelector("#formBuscar").addEventListener("submit", (e) => { e.preventDefault(); caja.querySelector("a")?.focus(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !caja.hidden) { caja.hidden = true; campo.focus(); }
    if (e.key === "/" && document.activeElement !== campo && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) { e.preventDefault(); campo.focus(); }
    const enlaces = [...caja.querySelectorAll("a")];
    const actual = enlaces.indexOf(document.activeElement);
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !caja.hidden && enlaces.length) {
      e.preventDefault();
      const siguiente = e.key === "ArrowDown" ? actual + 1 : actual - 1;
      if (siguiente < 0) campo.focus(); else enlaces[Math.min(siguiente, enlaces.length - 1)].focus();
    }
  });
  caja.addEventListener("click", () => { caja.hidden = true; });
})();
