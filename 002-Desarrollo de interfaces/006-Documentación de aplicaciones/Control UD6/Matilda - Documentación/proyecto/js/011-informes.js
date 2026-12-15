/** La pantalla «Informes»: elegir informe, filtros e idioma; verlo, imprimirlo y exportarlo. */
import { construirInforme, construirCombinado, esVacio, dibujarInforme, dibujarFiltros, generarPdf, graficoAImagen,
  exportarCsv, exportarHtml, exportarExcel, descargar, nombreArchivo, t, texto } from "../informes/index.js";
import { ACTIVIDAD, TAREAS, DIARIO, COMPLETO } from "./010-definiciones-informes.js";
import { $, crear, avisar } from "./002-comun.js";

const LISTA = [ACTIVIDAD, TAREAS, DIARIO, COMPLETO];
const TIPOS = {
  csv: ["text/csv;charset=utf-8", "csv"], html: ["text/html;charset=utf-8", "html"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx"]
};

/**
 * Pone en marcha la pantalla «Informes».
 * @param {object} app La aplicación (con app.estado, los datos guardados).
 * @param {object} [opciones]
 * @param {function(HTMLElement): void} [opciones.alDibujarFiltros] Se llama cada vez que se dibujan los filtros.
 * @returns {{alMostrar: Function, generar: Function, obtenerModelo: Function}}
 */
export function iniciarInformes(app, { alDibujarFiltros = () => {} } = {}) {
  let modelo = null;            // el informe que se está viendo
  let filtros = null;           // los controles de filtro actuales

  const idioma = () => $("#informeIdioma").value;
  const definicion = () => LISTA.find((d) => d.id === $("#informeTipo").value);
  // El informe completo usa los filtros del primero y del segundo: fechas y área.
  const definicionFiltros = () => (definicion().informes ? { ...ACTIVIDAD, filtros: ACTIVIDAD.filtros } : definicion());

  function pintarTipos() {
    const elegido = $("#informeTipo").value || ACTIVIDAD.id;
    $("#informeTipo").replaceChildren(...LISTA.map((d) => crear("option", { value: d.id }, texto(d.titulo, idioma()))));
    $("#informeTipo").value = elegido;
  }

  function pintarFiltros() {
    const anteriores = filtros ? filtros.leer() : {};
    const d = definicionFiltros();
    filtros = dibujarFiltros(d, app.estado, idioma(), anteriores, () => { if (modelo) generar(); });
    $("#informeFiltros").replaceChildren(filtros.nodo);
    alDibujarFiltros($("#informeFiltros")); // la ayuda de cada filtro se añade desde fuera
  }

  function activarSalidas() {
    const hay = Boolean(modelo) && !esVacio(modelo);
    for (const boton of document.querySelectorAll("[data-salida]")) boton.disabled = !hay;
  }

  function generar() {
    const d = definicion();
    modelo = d.informes
      ? construirCombinado(d, app.estado, filtros.leer(), idioma())
      : construirInforme(d, app.estado, filtros.leer(), idioma());
    $("#informeVista").replaceChildren(dibujarInforme(modelo));
    activarSalidas();
    if (esVacio(modelo)) avisar(t("sinDatos", idioma()));
  }

  $("#formInforme").addEventListener("submit", (e) => { e.preventDefault(); generar(); });
  $("#informeTipo").addEventListener("change", () => { pintarFiltros(); if (modelo) generar(); });
  $("#informeIdioma").addEventListener("change", () => { pintarTipos(); pintarFiltros(); if (modelo) generar(); });

  const imagenes = () => (modelo.combinado ? modelo.secciones : [modelo]).map((s) => (s.grafico && !s.vacio ? graficoAImagen(s.grafico) : null));
  const nombre = () => `${nombreArchivo(modelo.titulo)}-${new Date().toISOString().slice(0, 10)}`;

  async function salida(tipo) {
    if (!modelo || esVacio(modelo)) return avisar(t("sinDatos", idioma()));
    try {
      if (tipo === "pdf") {
        descargar(await generarPdf(modelo), `${nombre()}.pdf`, "application/pdf");
      } else if (tipo === "imprimir") {
        // Se imprime el mismo PDF, así los números de página salen bien.
        await globalThis.pdfMake.createPdf((await import("../informes/index.js")).definicionPdf(modelo, imagenes())).print();
      } else if (tipo === "xlsx") {
        descargar(new Blob([exportarExcel(modelo, globalThis.XLSX)], { type: TIPOS.xlsx[0] }), `${nombre()}.xlsx`);
      } else if (tipo === "csv") {
        descargar(exportarCsv(modelo), `${nombre()}.csv`, TIPOS.csv[0]);
      } else if (tipo === "html") {
        descargar(exportarHtml(modelo, imagenes()), `${nombre()}.html`, TIPOS.html[0]);
      }
      if (tipo !== "imprimir") avisar(`${tipo.toUpperCase()} listo.`);
    } catch (error) {
      console.error(error);
      avisar("No he podido generar ese archivo. Prueba con otro formato.");
    }
  }
  for (const boton of document.querySelectorAll("[data-salida]")) boton.addEventListener("click", () => salida(boton.dataset.salida));

  function alMostrar() {
    pintarTipos();
    pintarFiltros();
    if (modelo) generar(); // por si los datos han cambiado
  }

  pintarTipos();
  pintarFiltros();
  activarSalidas();
  return { alMostrar, generar, obtenerModelo: () => modelo };
}
