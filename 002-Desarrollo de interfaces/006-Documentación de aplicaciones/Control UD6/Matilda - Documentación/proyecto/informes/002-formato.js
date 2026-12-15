import { idiomaValido, t } from "./001-idiomas.js";

const LOCAL = { es: "es-ES", en: "en-GB" };

/** "2026-12-14" -> 14/12/2026 (o en inglés 14/12/2026 con formato de Reino Unido). */
export function formatearFecha(iso, idioma = "es") {
  if (!iso) return "";
  const [anio, mes, dia] = String(iso).split("-").map(Number);
  if (!anio || !mes || !dia) return String(iso);
  return new Intl.DateTimeFormat(LOCAL[idiomaValido(idioma)], { day: "2-digit", month: "2-digit", year: "numeric" })
    .format(new Date(anio, mes - 1, dia, 12));
}

export function formatearFechaHora(fecha, idioma = "es") {
  return new Intl.DateTimeFormat(LOCAL[idiomaValido(idioma)], { dateStyle: "medium", timeStyle: "short" }).format(fecha);
}

/** 85 -> "1 h 25 min"; 25 -> "25 min". */
/**
 * Da formato a una duración: 85 -> "1 h 25 min".
 * @param {number} total Minutos.
 * @param {string} [idioma] "es" o "en".
 * @returns {string}
 */
export function formatearMinutos(total, idioma = "es") {
  const minutos = Math.round(Number(total) || 0);
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (!h) return `${m} ${t("minutos", idioma)}`;
  return `${h} ${t("horas", idioma)} ${String(m).padStart(2, "0")} ${t("minutos", idioma)}`;
}

export function formatearNumero(valor, idioma = "es") {
  return new Intl.NumberFormat(LOCAL[idiomaValido(idioma)], { maximumFractionDigits: 2 }).format(Number(valor) || 0);
}

/** Convierte un valor según el tipo de la columna. */
/**
 * Da formato a un valor según el tipo de su columna.
 * @param {*} valor El dato.
 * @param {string} tipo "texto", "fecha", "numero", "minutos" o "porcentaje".
 * @param {string} [idioma] "es" o "en".
 * @returns {string} Texto listo para mostrar; vacío si no hay dato.
 */
export function formatearValor(valor, tipo, idioma = "es") {
  if (valor === null || valor === undefined || valor === "") return "";
  if (tipo === "fecha") return formatearFecha(valor, idioma);
  if (tipo === "minutos") return formatearMinutos(valor, idioma);
  if (tipo === "numero") return formatearNumero(valor, idioma);
  if (tipo === "porcentaje") return `${formatearNumero(valor, idioma)} %`;
  if (typeof valor === "boolean") return valor ? t("si", idioma) : t("no", idioma);
  return String(valor);
}
