/** Ajustes de lectura: valores por defecto, límites, temas y contraste. */
/* Color de la propia aplicación (menús, biblioteca y paneles), aparte del de la página de lectura. */
export const TONOS_APP = {
  ivory: { nombre: "Ivory", fondo: "#F3F1EC" },
  blanco: { nombre: "Blanco", fondo: "#FFFFFF" },
  gris: { nombre: "Gris", fondo: "#DADCDF" },
  arena: { nombre: "Arena", fondo: "#EDE4D3" },
  rosa: { nombre: "Rosa", fondo: "#F5E5E9" },
  lavanda: { nombre: "Lavanda", fondo: "#EAE6F3" },
  celeste: { nombre: "Celeste", fondo: "#E3EDF3" },
  menta: { nombre: "Menta", fondo: "#E3EFE7" }
};

export const TONOS_APP_OSCUROS = {
  grafito: { nombre: "Grafito", fondo: "#1D1E22" },
  noche: { nombre: "Noche", fondo: "#111214" },
  cafe: { nombre: "Café", fondo: "#211B16" },
  ciruela: { nombre: "Ciruela", fondo: "#221926" },
  azul: { nombre: "Azul noche", fondo: "#151B28" },
  bosque: { nombre: "Bosque", fondo: "#16201A" }
};

/* Tonos pensados para leer: todos superan un contraste de 7:1. */
export const TEMAS = {
  ivory: { nombre: "Marfil claro", fondo: "#F3F1EC", tinta: "#232220" },
  blanco: { nombre: "Blanco", fondo: "#FFFFFF", tinta: "#1E1E1E" },
  papel: { nombre: "Papel", fondo: "#FBFAF7", tinta: "#1E1E1E" },
  marfil: { nombre: "Marfil", fondo: "#F8F1DF", tinta: "#2E2A22" },
  sepia: { nombre: "Sepia", fondo: "#F1E7D3", tinta: "#3B3125" },
  melocoton: { nombre: "Melocotón", fondo: "#FBE6D8", tinta: "#3A2A22" },
  rosa: { nombre: "Rosa pastel", fondo: "#F9E4EA", tinta: "#37242B" },
  lavanda: { nombre: "Lavanda", fondo: "#ECE6F6", tinta: "#2A2438" },
  celeste: { nombre: "Celeste", fondo: "#E2EEF6", tinta: "#1F2C36" },
  menta: { nombre: "Menta", fondo: "#E1F0E6", tinta: "#1F3027" },
  niebla: { nombre: "Niebla", fondo: "#E4E5E7", tinta: "#202327" },
  propio: { nombre: "Mis colores" }
};

export const TEMAS_OSCUROS = {
  grafito: { nombre: "Grafito", fondo: "#2B2D31", tinta: "#E3E3E3" },
  noche: { nombre: "Noche", fondo: "#101113", tinta: "#BDBDBD" },
  cafe: { nombre: "Café", fondo: "#231C16", tinta: "#E6D9C8" },
  ciruela: { nombre: "Ciruela", fondo: "#241A27", tinta: "#E8DAEA" },
  azul: { nombre: "Azul noche", fondo: "#151C2B", tinta: "#D5DEEF" },
  bosque: { nombre: "Bosque noche", fondo: "#16231C", tinta: "#D6E4D9" },
  contraste: { nombre: "Alto contraste", fondo: "#000000", tinta: "#FFFFFF" },
  propio: { nombre: "Mis colores" }
};

/** Muestras para componer "Mis colores", en claro y en oscuro. */
export const MUESTRAS = {
  fondo: ["#FFFDF8", "#F8F1DF", "#FDF3C9", "#FBE6D8", "#F9E4EA", "#ECE6F6", "#E2EEF6", "#E1F0E6", "#E4E5E7"],
  tinta: ["#1E1E1E", "#3B3125", "#37242B", "#2A2438", "#1F2C36", "#1F3027"],
  fondoOscuro: ["#101113", "#2B2D31", "#231C16", "#2E1F26", "#241A27", "#1F1D30", "#151C2B", "#13262A", "#16231C"],
  tintaOscuro: ["#FFFFFF", "#E3E3E3", "#E6D9C8", "#F4DCE4", "#E3DCF5", "#D5DEEF", "#D6E4D9"]
};

export const FUENTES = {
  literata: { nombre: "Literata", familia: "'Literata', Georgia, serif" },
  georgia: { nombre: "Georgia", familia: "Georgia, 'Times New Roman', serif" },
  inter: { nombre: "Inter", familia: "'Inter', system-ui, sans-serif" },
  atkinson: { nombre: "Atkinson Hyperlegible", familia: "'Atkinson Hyperlegible', Verdana, sans-serif" },
  lexend: { nombre: "Lexend", familia: "'Lexend', Verdana, sans-serif" },
  mono: { nombre: "Monoespaciada", familia: "'JetBrains Mono', ui-monospace, monospace" }
};

export const RANGOS = {
  tamano: { texto: "Tamaño de letra", min: 14, max: 40, paso: 1, unidad: "px" },
  interlineado: { texto: "Interlineado", min: 1.2, max: 2.6, paso: 0.1, unidad: "" },
  letras: { texto: "Espacio entre letras", min: 0, max: 0.2, paso: 0.01, unidad: "em" },
  palabras: { texto: "Espacio entre palabras", min: 0, max: 0.6, paso: 0.02, unidad: "em" },
  parrafo: { texto: "Espacio entre párrafos", min: 0, max: 2.4, paso: 0.2, unidad: "em" },
  ancho: { texto: "Ancho de la columna", min: 20, max: 70, paso: 2, unidad: "rem" },
  velocidad: { texto: "Velocidad del desplazamiento automático", min: 10, max: 120, paso: 5, unidad: "px/s" }
};

export const OPCIONES = {
  tono: Object.keys(TONOS_APP),
  tonoOscuro: Object.keys(TONOS_APP_OSCUROS),
  tema: Object.keys(TEMAS),
  temaOscuro: Object.keys(TEMAS_OSCUROS),
  fuente: Object.keys(FUENTES),
  modo: ["paginas", "scroll"],
  animacion: ["deslizar", "fundido", "hoja", "ninguna"],
  alineacion: ["left", "justify"],
  columnas: ["1", "2"],
  formatoTiempo: ["horas", "min"]
};

export const POR_DEFECTO = {
  oscuro: false, tono: "ivory", tonoOscuro: "grafito", tema: "ivory", fondo: "#FFFDF8", tinta: "#1E1E1E", temaOscuro: "grafito", fondoOscuro: "#2B2D31", tintaOscuro: "#E3E3E3", fuente: "literata",
  tamano: 19, interlineado: 1.6, letras: 0, palabras: 0, parrafo: 0.8, ancho: 38, velocidad: 35,
  modo: "paginas", animacion: "deslizar", alineacion: "left", columnas: "1", guiones: false, regla: false,
  verPorcentaje: true, verPagina: true, verTiempo: true, formatoTiempo: "horas"
};

export const PERFILES = {
  original: { nombre: "Por defecto", ajustes: POR_DEFECTO },
  comodo: { nombre: "Lectura larga", ajustes: { ...POR_DEFECTO, tema: "sepia", tamano: 21, interlineado: 1.8, ancho: 34 } },
  dislexia: { nombre: "Más espaciado", ajustes: { fuente: "atkinson", tamano: 21, interlineado: 2, letras: 0.06, palabras: 0.2, parrafo: 1.6, ancho: 34 } },
  vision: { nombre: "Letra grande", ajustes: { oscuro: true, temaOscuro: "contraste", fuente: "atkinson", tamano: 30, ancho: 40 } }
};

const esColor = (v) => typeof v === "string" && v.length === 7 && v[0] === "#" && !Number.isNaN(Number(`0x${v.slice(1)}`));

/** Todo lo que llega (guardado o del formulario) se valida y se limita. */
export function validar(dados = {}) {
  const ajustes = { ...POR_DEFECTO };
  for (const [clave, rango] of Object.entries(RANGOS)) {
    const valor = Number(dados?.[clave]);
    if (dados?.[clave] !== undefined && Number.isFinite(valor)) {
      ajustes[clave] = Math.round(Math.min(rango.max, Math.max(rango.min, valor)) * 100) / 100;
    }
  }
  for (const [clave, lista] of Object.entries(OPCIONES)) if (lista.includes(dados?.[clave])) ajustes[clave] = dados[clave];
  for (const clave of ["fondo", "tinta", "fondoOscuro", "tintaOscuro"]) if (esColor(dados?.[clave])) ajustes[clave] = dados[clave];
  for (const clave of ["guiones", "regla", "oscuro", "verPorcentaje", "verPagina", "verTiempo"]) if (typeof dados?.[clave] === "boolean") ajustes[clave] = dados[clave];
  return ajustes;
}

export function colores(ajustes) {
  if (ajustes.oscuro) {
    return ajustes.temaOscuro === "propio" ? { fondo: ajustes.fondoOscuro, tinta: ajustes.tintaOscuro } : TEMAS_OSCUROS[ajustes.temaOscuro];
  }
  return ajustes.tema === "propio" ? { fondo: ajustes.fondo, tinta: ajustes.tinta } : TEMAS[ajustes.tema];
}

/** "quedan 135 min" o "quedan 2 h 15 min". */
export function tiempoRestante(minutos, formato) {
  if (!minutos) return "terminado";
  if (formato === "min" || minutos < 60) return `quedan ${minutos} min`;
  const resto = minutos % 60;
  return `quedan ${Math.floor(minutos / 60)} h${resto ? ` ${resto} min` : ""}`;
}

/** El texto de la barra inferior con lo que se haya elegido ver. */
export function textoProgreso({ pagina, paginas, progreso, minutos }, ajustes) {
  const partes = [];
  if (ajustes.verPagina) partes.push(`Página ${pagina + 1} de ${paginas} del capítulo`);
  if (ajustes.verPorcentaje) partes.push(`${Math.round(progreso * 100)} % del libro`);
  if (ajustes.verTiempo) partes.push(tiempoRestante(minutos, ajustes.formatoTiempo));
  return partes.join(" · ");
}

/** Contraste entre dos colores según la fórmula de WCAG (de 1 a 21). */
export function contraste(uno, otro) {
  const luz = (color) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(color.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [alta, baja] = [luz(uno), luz(otro)].sort((a, b) => b - a);
  return (alta + 0.05) / (baja + 0.05);
}

export function avisoContraste(fondo, tinta) {
  const valor = contraste(fondo, tinta);
  const texto = valor.toFixed(1).replace(".", ",");
  if (valor >= 7) return { nivel: "bien", mensaje: `Contraste ${texto}:1. Muy legible (nivel AAA).` };
  if (valor >= 4.5) return { nivel: "justo", mensaje: `Contraste ${texto}:1. Suficiente (nivel AA).` };
  return { nivel: "mal", mensaje: `Contraste ${texto}:1. Costará leer: busca al menos 4,5:1 con un color más claro u oscuro.` };
}

const CLAVE = "ready.ajustes";
export function cargarAjustes() {
  try { return validar(JSON.parse(localStorage.getItem(CLAVE))); } catch { return { ...POR_DEFECTO }; }
}
export function guardarAjustes(ajustes) {
  try { localStorage.setItem(CLAVE, JSON.stringify(ajustes)); } catch { /* sin almacenamiento: duran la sesión */ }
}
