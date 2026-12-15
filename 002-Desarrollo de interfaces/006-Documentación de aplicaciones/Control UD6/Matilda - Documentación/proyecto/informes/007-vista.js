/** La vista previa en pantalla (y para imprimir) y los controles de los filtros. */
import { t, texto } from "./001-idiomas.js";
import { formatearFechaHora, formatearValor } from "./002-formato.js";
import { opcionesFiltro } from "./003-modelo.js";
import { crearGrafico, describirGrafico } from "./005-graficos.js";

function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) if (valor !== null && valor !== undefined) nodo.setAttribute(clave, valor);
  nodo.append(...hijos);
  return nodo;
}

const ES_NUMERICA = (c) => c.tipo === "numero" || c.tipo === "minutos" || c.tipo === "porcentaje";

/** Las filas de la tabla de un informe: grupos, líneas, subtotales y total. Cada una es un <tr>. */
function filasTabla(s) {
  const idioma = s.idioma;
  // Después de la etiqueta (que ocupa spanEtiqueta columnas) van solo las columnas restantes.
  const celdasSuma = (sumas) => s.columnas.slice(s.spanEtiqueta - 1).map((c) => el("td", { class: ES_NUMERICA(c) ? "num" : null }, c.campo in sumas ? formatearValor(sumas[c.campo], c.tipo, idioma) : ""));
  const filas = [];
  for (const grupo of s.grupos) {
    if (s.agrupado) filas.push(el("tr", { class: "grupo" }, el("th", { scope: "colgroup", colspan: String(s.columnas.length + 1) }, `${s.tituloGrupo}: ${grupo.titulo}`)));
    for (const l of grupo.filas) {
      filas.push(el("tr", {}, el("td", { class: "num" }, String(l.n)), ...l.textos.map((x, i) => el("td", { class: ES_NUMERICA(s.columnas[i]) ? "num" : null }, x))));
    }
    if (s.agrupado) filas.push(el("tr", { class: "subtotal" }, el("th", { scope: "row", colspan: String(s.spanEtiqueta) }, `${t("subtotal", idioma)} (${grupo.recuento})`), ...celdasSuma(grupo.subtotales)));
  }
  filas.push(el("tr", { class: "total" }, el("th", { scope: "row", colspan: String(s.spanEtiqueta) }, `${t("total", idioma)} (${s.recuento})`), ...celdasSuma(s.totales)));
  return filas;
}

/** Una tabla nueva con su cabecera. Cuando el informe sigue en la página siguiente, se repite. */
function tablaNueva(s) {
  const cabecera = el("tr", {}, el("th", { scope: "col", class: "num" }, t("numero", s.idioma)),
    ...s.columnas.map((c) => el("th", { scope: "col", class: ES_NUMERICA(c) ? "num" : null }, c.titulo)));
  const cuerpo = el("tbody");
  return { tabla: el("table", {}, el("caption", { class: "solo-lector" }, s.titulo), el("thead", {}, cabecera), cuerpo), cuerpo };
}

function cabeceraSeccion(s, nivel) {
  const idioma = s.idioma;
  const bloque = el("div", { class: "informe-seccion" }, el(`h${nivel}`, {}, s.titulo));
  if (s.descripcion) bloque.append(el("p", { class: "informe-meta" }, s.descripcion));
  bloque.append(el("p", { class: "informe-meta" }, `${t("filtros", idioma)}: `,
    ...(s.filtros.length ? s.filtros.flatMap((f, i) => [i ? " · " : "", `${f.etiqueta} `, el("strong", {}, f.valor)]) : [t("sinFiltros", idioma)])));
  return bloque;
}

function graficoSeccion(s) {
  const lienzo = crearGrafico(s.grafico, { tema: "claro" }); // la hoja es siempre blanca, como el papel
  lienzo.setAttribute("role", "img");
  lienzo.setAttribute("aria-label", describirGrafico(s.grafico, s.idioma));
  return el("figure", { class: "informe-grafico" }, lienzo, el("figcaption", { class: "solo-lector" }, describirGrafico(s.grafico, s.idioma)));
}

/**
 * Dibuja el informe en páginas del tamaño de un A4, cada una con su cabecera y su pie
 * con la fecha y «Página X de Y». Las tablas largas pasan a la página siguiente
 * repitiendo la fila de encabezados, y cada subinforme empieza en una página nueva.
 * La paginación mide el contenido, así que es aproximada: el PDF puede cortar en otro sitio.
 * @param {object} modelo Informe construido (simple o combinado).
 * @returns {HTMLElement} El contenedor con todas las páginas.
 */
export function dibujarInforme(modelo) {
  const idioma = modelo.idioma;
  const contenedor = el("div", { class: "informe-paginas", "aria-label": modelo.titulo, role: "group" });
  // Para medir, las páginas deben estar en el documento; se dibujan fuera de la vista y luego se devuelven.
  const taller = el("div", { class: "informe-medida" });
  document.body.append(taller);
  const paginas = [];

  function paginaNueva() {
    const cuerpo = el("div", { class: "informe-cuerpo" });
    const numero = el("span", { class: "informe-pagina" });
    const hoja = el("article", { class: "informe-hoja", "aria-label": modelo.titulo },
      el("header", { class: "informe-cabecera" }, el("span", { class: "informe-marca" }, "Matilda"), el("span", {}, modelo.titulo)),
      cuerpo,
      el("footer", { class: "informe-pie" }, el("span", {}, t("generado", idioma, { fecha: formatearFechaHora(modelo.generado, idioma) })), numero));
    taller.append(hoja);
    const pagina = { hoja, cuerpo, numero };
    paginas.push(pagina);
    return pagina;
  }

  let actual = paginaNueva();
  const sobra = () => actual.cuerpo.scrollHeight > actual.cuerpo.clientHeight + 1;
  const vacia = () => actual.cuerpo.children.length === 0;

  /** Pone un bloque en la página actual; si no cabe, lo pasa a una página nueva. */
  function colocar(nodo) {
    actual.cuerpo.append(nodo);
    if (sobra() && actual.cuerpo.children.length > 1) {
      nodo.remove();
      actual = paginaNueva();
      actual.cuerpo.append(nodo);
    }
  }

  function seccion(s, nivel, nueva) {
    if (nueva && !vacia()) actual = paginaNueva();
    const inicio = cabeceraSeccion(s, nivel);
    if (s.vacio) {
      inicio.append(el("div", { class: "informe-vacio", role: "status" }, el("strong", {}, t("sinDatos", s.idioma)), el("p", {}, t("sugerencia", s.idioma))));
      colocar(inicio);
      return;
    }
    const filas = filasTabla(s);
    let { tabla, cuerpo } = tablaNueva(s);
    // El título, los filtros y la primera fila van juntos: un título nunca se queda solo al final de una página.
    cuerpo.append(filas.shift());
    inicio.append(tabla);
    colocar(inicio);
    for (const fila of filas) {
      cuerpo.append(fila);
      if (sobra()) {
        fila.remove();
        actual = paginaNueva();
        ({ tabla, cuerpo } = tablaNueva(s));
        cuerpo.append(fila);
        actual.cuerpo.append(tabla);
      }
    }
    if (s.grafico) colocar(graficoSeccion(s));
  }

  if (modelo.combinado) {
    const titulo = el("div", { class: "informe-seccion" }, el("h2", {}, modelo.titulo));
    if (modelo.descripcion) titulo.append(el("p", { class: "informe-meta" }, modelo.descripcion));
    colocar(titulo);
    modelo.secciones.forEach((s, i) => seccion(s, 3, i > 0));
  } else {
    seccion(modelo, 2, false);
  }

  paginas.forEach((p, i) => {
    p.numero.textContent = t("pagina", idioma, { n: i + 1, total: paginas.length });
    contenedor.append(p.hoja);
  });
  taller.remove();
  return contenedor;
}

/** Crea los controles de los filtros de una definición. Devuelve { nodo, leer }. */
export function dibujarFiltros(definicion, datos, idioma, valoresIniciales = {}, alCambiar = () => {}) {
  const grupo = el("div", { class: "informe-filtros" });
  const lectores = [];
  for (const filtro of definicion.filtros || []) {
    if (filtro.tipo === "rango") {
      const desde = el("input", { type: "date", name: `${filtro.id}-desde`, value: valoresIniciales[filtro.id]?.desde || "" });
      const hasta = el("input", { type: "date", name: `${filtro.id}-hasta`, value: valoresIniciales[filtro.id]?.hasta || "" });
      for (const campo of [desde, hasta]) campo.addEventListener("change", alCambiar);
      // La ayuda (data-ayuda) va en la primera etiqueta del rango; quien use el componente decide qué hace con ella.
      grupo.append(el("label", { "data-ayuda": filtro.ayuda || null }, `${texto(filtro.titulo, idioma)}: ${t("desde", idioma)}`, desde), el("label", {}, t("hasta", idioma), hasta));
      lectores.push([filtro.id, () => ({ desde: desde.value, hasta: hasta.value })]);
    } else {
      const selector = el("select", { name: filtro.id }, el("option", { value: "" }, t("todos", idioma)),
        ...opcionesFiltro(definicion, filtro, datos, idioma).map((o) => el("option", { value: o.valor }, o.titulo)));
      selector.value = valoresIniciales[filtro.id] || "";
      selector.addEventListener("change", alCambiar);
      grupo.append(el("label", { "data-ayuda": filtro.ayuda || null }, texto(filtro.titulo, idioma), selector));
      lectores.push([filtro.id, () => selector.value]);
    }
  }
  return { nodo: grupo, leer: () => Object.fromEntries(lectores.map(([id, leer]) => [id, leer()])) };
}

