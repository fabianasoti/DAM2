/**
 * El modelo del informe: toma los datos, aplica los filtros, agrupa, numera las líneas
 * y calcula recuentos, subtotales y totales. No dibuja nada: de lo que sale de aquí
 * se encargan la vista, el PDF y las exportaciones, y por eso es fácil de probar.
 *
 * Definición de un informe:
 *   { id, titulo: {es, en}, fuente: (datos) => [filas],
 *     filtros: [{ id, tipo: "rango" | "seleccion", campo, titulo, opciones? }],
 *     columnas: [{ campo, titulo, tipo, total?: "suma", valores?: {clave: {es, en}} }],
 *     agrupar?: { campo, titulo, orden? }, orden?: { campo, descendente? },
 *     grafico?: { tipo: "barras" | "sectores" | "lineas", por: "grupo" | campo, valor: "cuenta" | campo, titulo,
 *                 alternativa?: { tipo, por, valor, titulo } } }  // alternativa: se usa si la principal tiene un solo punto
 */
import { texto, t, idiomaValido } from "./001-idiomas.js";
import { formatearValor } from "./002-formato.js";

const comparar = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Texto que se ve de un valor de una columna (por ejemplo "pendiente" -> "Por hacer"). */
export function etiquetaValor(columna, valor, idioma) {
  if (columna?.valores && columna.valores[valor] !== undefined) return texto(columna.valores[valor], idioma);
  return formatearValor(valor, columna?.tipo, idioma);
}

function pasaFiltros(fila, filtros, valores) {
  for (const filtro of filtros || []) {
    const elegido = valores?.[filtro.id];
    if (elegido === undefined || elegido === null || elegido === "") continue;
    if (filtro.tipo === "rango") {
      const dato = fila[filtro.campo];
      if (elegido.desde && (!dato || dato < elegido.desde)) return false;
      if (elegido.hasta && (!dato || dato > elegido.hasta)) return false;
    } else if (fila[filtro.campo] !== elegido) {
      return false;
    }
  }
  return true;
}

function sumarColumnas(columnas, filas) {
  const sumas = {};
  for (const columna of columnas) {
    if (columna.total === "suma") sumas[columna.campo] = filas.reduce((total, f) => total + (Number(f[columna.campo]) || 0), 0);
  }
  return sumas;
}

/** Los puntos (etiqueta y valor) de un gráfico, según cómo se pida: por grupo o por el valor de una columna. */
function puntosGrafico(g, grupos, filas, columnas, idioma) {
  const valorDe = (lista) => (g.valor === "cuenta" ? lista.length : lista.reduce((total, f) => total + (Number(f[g.valor]) || 0), 0));
  if (g.por === "grupo") return grupos.map((grupo) => ({ etiqueta: grupo.titulo, valor: valorDe(grupo.filas.map((f) => f.datos)) }));
  const columna = columnas.find((c) => c.campo === g.por);
  const mapa = new Map();
  for (const fila of filas) mapa.set(fila[g.por], [...(mapa.get(fila[g.por]) || []), fila]);
  return [...mapa.entries()].sort((a, b) => comparar(a[0], b[0]))
    .map(([clave, lista]) => ({ etiqueta: etiquetaValor(columna, clave, idioma), valor: valorDe(lista) }));
}

/**
 * El gráfico del informe. Un gráfico de una sola categoría no cuenta nada (un anillo entero, una línea
 * con un punto), así que se usa la alternativa de la definición, si la hay, y si no se cambia el tipo.
 */
function datosGrafico(definicion, grupos, filas, columnas, idioma) {
  const principal = definicion.grafico;
  if (!principal || !filas.length) return null;
  let g = principal;
  let puntos = puntosGrafico(g, grupos, filas, columnas, idioma);
  if (puntos.length < 2 && principal.alternativa) {
    g = { ...principal, ...principal.alternativa };
    puntos = puntosGrafico(g, grupos, filas, columnas, idioma);
  }
  let tipo = g.tipo;
  if (puntos.length < 2 && (tipo === "sectores" || tipo === "lineas")) tipo = "barras";
  return { tipo, titulo: texto(g.titulo, idioma), etiquetas: puntos.map((p) => p.etiqueta),
    valores: puntos.map((p) => Math.round(p.valor * 100) / 100), formato: g.formato || "numero" };
}

/** Crea el modelo de un informe. `ahora` se puede cambiar en las pruebas. */
export function construirInforme(definicion, datos, filtros = {}, idioma = "es", ahora = new Date()) {
  idioma = idiomaValido(idioma);
  const columnas = definicion.columnas.map((c) => ({ ...c, titulo: texto(c.titulo, idioma) }));
  const todas = definicion.fuente(datos);
  let filas = todas.filter((f) => pasaFiltros(f, definicion.filtros, filtros));

  if (definicion.orden) {
    const { campo, descendente } = definicion.orden;
    filas = [...filas].sort((a, b) => (descendente ? -1 : 1) * comparar(a[campo], b[campo]));
  }

  // Los grupos salen en el orden indicado o, si no, ordenados por su valor.
  let grupos;
  if (definicion.agrupar) {
    const { campo, orden } = definicion.agrupar;
    const columna = definicion.columnas.find((c) => c.campo === campo) || definicion.agrupar;
    const mapa = new Map();
    for (const fila of filas) mapa.set(fila[campo], [...(mapa.get(fila[campo]) || []), fila]);
    let claves = [...mapa.keys()];
    claves = orden ? orden.filter((k) => mapa.has(k)).concat(claves.filter((k) => !orden.includes(k))) : claves.sort(comparar);
    grupos = claves.map((clave) => ({ clave, titulo: etiquetaValor(columna, clave, idioma) || "—", datos: mapa.get(clave) }));
  } else {
    grupos = [{ clave: "", titulo: "", datos: filas }];
  }

  // Numeración continua a través de los grupos.
  let n = 0;
  grupos = grupos.map((grupo) => {
    const lineas = grupo.datos.map((fila) => {
      n += 1;
      return { n, datos: fila,
        textos: columnas.map((c) => etiquetaValor(c, fila[c.campo], idioma)),
        valores: columnas.map((c) => fila[c.campo]) };
    });
    return { clave: grupo.clave, titulo: grupo.titulo, filas: lineas, recuento: lineas.length,
      subtotales: sumarColumnas(columnas, grupo.datos) };
  });

  const modelo = {
    id: definicion.id, idioma, generado: ahora, titulo: texto(definicion.titulo, idioma),
    descripcion: texto(definicion.descripcion, idioma),
    // Las etiquetas «Subtotal» y «Total» ocupan las columnas de texto que hay antes de la primera suma.
    spanEtiqueta: 1 + (columnas.findIndex((c) => c.total === "suma") >= 0 ? columnas.findIndex((c) => c.total === "suma") : columnas.length),
    agrupado: Boolean(definicion.agrupar), tituloGrupo: definicion.agrupar ? texto(definicion.agrupar.titulo, idioma) : "",
    filtros: (definicion.filtros || []).map((f) => {
      const v = filtros?.[f.id];
      let valor = t("todos", idioma);
      if (f.tipo === "rango" && v && (v.desde || v.hasta)) {
        valor = `${v.desde ? formatearValor(v.desde, "fecha", idioma) : "…"} → ${v.hasta ? formatearValor(v.hasta, "fecha", idioma) : "…"}`;
      } else if (f.tipo !== "rango" && v) {
        const opcion = Array.isArray(f.opciones) ? f.opciones.find((o) => o.valor === v) : null;
        valor = opcion ? texto(opcion.titulo, idioma) : etiquetaValor(definicion.columnas.find((c) => c.campo === f.campo), v, idioma);
      }
      return { id: f.id, etiqueta: texto(f.titulo, idioma), valor, activo: valor !== t("todos", idioma) };
    }),
    columnas, grupos, recuento: n,
    totales: sumarColumnas(columnas, filas),
    vacio: n === 0
  };
  modelo.grafico = datosGrafico(definicion, grupos, filas, definicion.columnas, idioma);
  return modelo;
}

/** Los valores posibles de un filtro de selección, tomados de los propios datos. */
export function opcionesFiltro(definicion, filtro, datos, idioma = "es") {
  if (Array.isArray(filtro.opciones)) return filtro.opciones.map((o) => ({ valor: o.valor, titulo: texto(o.titulo, idioma) }));
  const columna = definicion.columnas.find((c) => c.campo === filtro.campo);
  const valores = [...new Set(definicion.fuente(datos).map((f) => f[filtro.campo]).filter((v) => v !== "" && v !== undefined))].sort(comparar);
  return valores.map((valor) => ({ valor, titulo: etiquetaValor(columna, valor, idioma) }));
}

/** Un informe formado por varios (subinformes) que comparten filtros. */
export function construirCombinado(combinado, datos, filtros = {}, idioma = "es", ahora = new Date()) {
  idioma = idiomaValido(idioma);
  return { combinado: true, id: combinado.id, idioma, generado: ahora, titulo: texto(combinado.titulo, idioma),
    descripcion: texto(combinado.descripcion, idioma),
    secciones: combinado.informes.map((d) => construirInforme(d, datos, filtros, idioma, ahora)),
    vacio: false };
}

export function esVacio(modelo) {
  return modelo.combinado ? modelo.secciones.every((s) => s.vacio) : modelo.vacio;
}
