/** Estado de la aplicación: guardado, rachas, logros y registro de tiempo. */
import { claveDia, sumarDias, rachaActual, mejorRacha } from "../componentes/index.js";

const CLAVE = "matilda.v1";
export const COLORES_MATERIA = ["#7F8F57", "#8E8AC0", "#C99A94", "#434D36", "#B7A267", "#6E8B8A"];
export const PALETAS = ["bosque", "lavanda", "rosa", "salvia"];

export const PIEZAS = { metas: "Tu meta de hoy", proximas: "Lo que viene", frase: "Frase", atajos: "A un toque", rachas: "Rachas", logros: "Tus logros" };
export const ATAJOS = { concentrar: "Empezar a concentrarme", ultima: "Abrir mi última libreta", libreta: "Nueva libreta", tarea: "Apuntar una tarea", agenda: "Ver mi agenda", actividad: "Ver mi camino" };

export function pizarraInicial() {
  const pieza = (tipo, ancho, texto = "") => ({ id: tipo, tipo, ancho, texto, z: 1 });
  return {
    version: 2,
    piezas: [pieza("metas", 3), pieza("proximas", 3), pieza("frase", 2, "Un paso a la vez."), pieza("atajos", 4), pieza("rachas", 6), pieza("logros", 6)],
    atajos: ["concentrar", "ultima"],
    pegatinas: [{ id: "flor", dibujo: "flor", propia: "", x: 100, y: 0, tam: 56, giro: 0, z: 2 }],
    propias: [],          // imágenes subidas: { id, src }
    ultimaLibreta: ""
  };
}

/** Lo que venga de una copia se revisa: tipos conocidos, números dentro de rango e imágenes de verdad. */
function revisarPizarra(p, antigua = false) {
  const lista = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
  const numero = (x, minimo, maximo, defecto) => (Number.isFinite(x) ? Math.min(maximo, Math.max(minimo, x)) : defecto);
  const propias = lista(p.propias).filter((i) => typeof i.src === "string" && i.src.startsWith("data:image/"));
  return {
    version: 2,
    piezas: lista(p.piezas).filter((x) => Object.hasOwn(PIEZAS, x.tipo))
      .map((x) => ({ id: String(x.tipo === "frase" ? x.id : x.tipo).split('"').join(""), tipo: x.tipo, ancho: numero(x.ancho, 1.5, 6, 3), texto: String(x.texto || ""), z: numero(x.z, 0, 9999, 1),
        ...(Number.isFinite(x.x) && Number.isFinite(x.y) ? { x: numero(x.x, 0, 100, 0), y: numero(x.y, 0, 4000, 0) } : {}) })),
    atajos: lista(p.atajos).filter((a) => Object.hasOwn(ATAJOS, a)),
    pegatinas: lista(p.pegatinas).filter((x) => x.dibujo || propias.some((i) => i.id === x.propia))
      .map((x) => ({ id: String(x.id), dibujo: String(x.dibujo || ""), propia: String(x.propia || ""),
        x: numero(x.x, 0, 100, 100), y: antigua ? numero(x.y, 0, 100, 0) * 6 : numero(x.y, 0, 4000, 0), // antes y era un %
        tam: numero(x.tam, 32, 240, 56), giro: numero(x.giro, 0, 360, 0), z: numero(x.z, 0, 9999, 2) })),
    propias,
    ultimaLibreta: String(p.ultimaLibreta || "")
  };
}

export function estadoInicial() {
  return {
    version: 1,
    perfil: { nombre: "" },
    ajustes: { paleta: "bosque", oscuro: false, letra: 16, metaTareas: 3, metaMinutos: 60 },
    accesos: [],
    tareas: [],
    plazos: {},        // id de tarea -> { dia, enPlazo }
    eventos: [],
    materias: [{ id: "general", nombre: "General", color: COLORES_MATERIA[0], cuadernos: [] }],
    tiempo: {},        // día -> segundos con la app a la vista
    sesiones: [],      // bloques de estudio terminados con el temporizador
    logros: {},        // id -> día en que se consiguió
    pizarra: pizarraInicial()
  };
}

export function nuevoId(prefijo = "id") {
  return `${prefijo}${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

/** Combina lo guardado con la forma esperada: lo que falte o sea de otro tipo se repone. */
export function normalizar(datos) {
  const base = estadoInicial();
  if (!datos || typeof datos !== "object") return base;
  for (const [clave, valor] of Object.entries(base)) {
    const dado = datos[clave];
    if (Array.isArray(valor)) {
      if (Array.isArray(dado)) base[clave] = dado.filter((x) => x !== null && x !== undefined);
    } else if (typeof valor === "object") {
      if (dado && typeof dado === "object" && !Array.isArray(dado)) base[clave] = { ...valor, ...dado };
    }
  }
  if (!PALETAS.includes(base.ajustes.paleta)) base.ajustes.paleta = "bosque"; // paletas de versiones anteriores
  base.pizarra = revisarPizarra(base.pizarra, Boolean(datos.pizarra) && datos.pizarra.version !== 2);
  base.materias = base.materias.filter((m) => m && Array.isArray(m.cuadernos));
  if (!base.materias.length) base.materias = estadoInicial().materias;
  // Antes había notas sin libreta: ahora van a una libreta, para no perder ninguna.
  if (Array.isArray(datos.notasSueltas) && datos.notasSueltas.length) {
    base.materias[0].cuadernos.push({ id: nuevoId("c"), nombre: "Notas rápidas", notas: datos.notasSueltas.filter(Boolean) });
  }
  return base;
}

export function cargar(almacen = localStorage) {
  try {
    return normalizar(JSON.parse(almacen.getItem(CLAVE)));
  } catch {
    return estadoInicial();
  }
}

export function guardar(estado, almacen = localStorage) {
  try {
    almacen.setItem(CLAVE, JSON.stringify(estado));
    return true;
  } catch {
    return false; // almacenamiento lleno o bloqueado
  }
}

/** "Cuaderno 1", "Nota 2"...: el siguiente número libre para ese prefijo. */
export function siguienteNombre(prefijo, elementos) {
  let mayor = 0;
  for (const { nombre } of elementos) {
    if (!nombre.startsWith(`${prefijo} `)) continue;
    const numero = Number(nombre.slice(prefijo.length + 1));
    if (Number.isInteger(numero) && numero > mayor) mayor = numero;
  }
  return `${prefijo} ${mayor + 1}`;
}

export function registrarAcceso(estado, hoy = claveDia()) {
  if (estado.accesos.includes(hoy)) return false;
  estado.accesos.push(hoy);
  return true;
}

export function anotarPlazo(estado, tarea, enPlazo) {
  if (tarea.limite) estado.plazos[tarea.id] = { dia: tarea.completada, enPlazo };
}

/** Si una tarea vuelve a abrirse, deja de contar como entregada. */
export function revisarPlazos(estado) {
  for (const tarea of estado.tareas) {
    if (tarea.estado !== "hecho") delete estado.plazos[tarea.id];
  }
}

/**
 * Entregas en plazo seguidas. Cuentan en orden de fecha las tareas terminadas
 * y también las que han vencido sin terminar (esas cortan la racha).
 */
export function rachaPlazos(estado, hoy = claveDia()) {
  const hechos = Object.values(estado.plazos).map((p) => ({ dia: p.dia, bien: p.enPlazo }));
  const vencidas = estado.tareas
    .filter((t) => t.estado !== "hecho" && t.limite && t.limite < hoy)
    .map((t) => ({ dia: sumarDias(t.limite, 1), bien: false }));
  const orden = [...hechos, ...vencidas].sort((a, b) => a.dia.localeCompare(b.dia) || Number(a.bien) - Number(b.bien));
  let actual = 0;
  let mejor = 0;
  for (const paso of orden) {
    actual = paso.bien ? actual + 1 : 0;
    mejor = Math.max(mejor, actual);
  }
  return { actual, mejor };
}

export function sumarTiempo(estado, segundos, hoy = claveDia()) {
  if (segundos > 0) estado.tiempo[hoy] = (estado.tiempo[hoy] || 0) + segundos;
}

export function registrarSesion(estado, { segundos, materia = "general", metodo = "pomodoro", tarea = "" }, hoy = claveDia()) {
  if (!(segundos >= 60)) return false; // menos de un minuto no cuenta como estudio
  estado.sesiones.push({ dia: hoy, segundos, materia, metodo, tarea });
  return true;
}

export function resumen(estado, hoy = claveDia()) {
  const sumar = (lista) => lista.reduce((total, s) => total + s.segundos, 0);
  const notas = estado.materias.flatMap((m) => m.cuadernos.flatMap((c) => c.notas));
  const deHoy = estado.sesiones.filter((s) => s.dia === hoy);
  return {
    accesoActual: rachaActual(estado.accesos, hoy),
    accesoMejor: mejorRacha(estado.accesos),
    plazos: rachaPlazos(estado, hoy),
    hechas: estado.tareas.filter((t) => t.estado === "hecho").length,
    hechasHoy: estado.tareas.filter((t) => t.estado === "hecho" && t.completada === hoy).length,
    estudioHoy: sumar(deHoy),
    estudioTotal: sumar(estado.sesiones),
    rondasHoy: deHoy.length,
    appHoy: estado.tiempo[hoy] || 0,
    appTotal: Object.values(estado.tiempo).reduce((a, b) => a + b, 0),
    notas: notas.length
  };
}

export const LOGROS = [
  { id: "primera", nombre: "Primer paso", descripcion: "Termina tu primera tarea", simbolo: "✿", meta: 1, valor: (r) => r.hechas },
  { id: "diez", nombre: "Imparable", descripcion: "Termina 10 tareas", simbolo: "✦", meta: 10, valor: (r) => r.hechas },
  { id: "racha3", nombre: "Constancia", descripcion: "Entra 3 días seguidos", simbolo: "☀", meta: 3, valor: (r) => r.accesoMejor },
  { id: "racha7", nombre: "Semana redonda", descripcion: "Entra 7 días seguidos", simbolo: "☘", meta: 7, valor: (r) => r.accesoMejor },
  { id: "plazo5", nombre: "Puntual", descripcion: "5 entregas en plazo seguidas", simbolo: "⏱", meta: 5, valor: (r) => r.plazos.mejor },
  { id: "hora1", nombre: "Primera hora", descripcion: "Concéntrate 60 minutos", simbolo: "♨", meta: 60, valor: (r) => Math.floor(r.estudioTotal / 60) },
  { id: "hora10", nombre: "Maratón", descripcion: "Concéntrate 10 horas", simbolo: "♛", meta: 10, valor: (r) => Math.floor(r.estudioTotal / 3600) },
  { id: "rondas4", nombre: "En la zona", descripcion: "4 bloques de concentración en un día", simbolo: "◎", meta: 4, valor: (r) => r.rondasHoy },
  { id: "notas5", nombre: "Cronista", descripcion: "Crea 5 notas", simbolo: "✎", meta: 5, valor: (r) => r.notas }
];

/** Devuelve los logros recién conseguidos. Un logro conseguido no se pierde. */
export function revisarLogros(estado, hoy = claveDia()) {
  const datos = resumen(estado, hoy);
  const nuevos = LOGROS.filter((l) => !estado.logros[l.id] && l.valor(datos) >= l.meta);
  for (const logro of nuevos) estado.logros[logro.id] = hoy;
  return nuevos;
}

/** Segundos dedicados a cada tarea con el temporizador. */
export function tiempoPorTarea(estado) {
  const total = {};
  for (const s of estado.sesiones) if (s.tarea) total[s.tarea] = (total[s.tarea] || 0) + s.segundos;
  return total;
}

/** Texto sin tildes ni mayúsculas, para buscar. */
export function simplificar(texto) {
  return [...String(texto).normalize("NFD")].filter((c) => c < "\u0300" || c > "\u036f").join("").toLowerCase();
}

/** ¿La tarea cumple lo escrito y los filtros elegidos? */
export function coincideTarea(tarea, { texto = "", area = "", plazo = "" } = {}, hoy = claveDia()) {
  if (texto && !simplificar(`${tarea.titulo} ${tarea.materia}`).includes(simplificar(texto.trim()))) return false;
  if (area && tarea.materia !== area) return false;
  const abierta = tarea.estado !== "hecho";
  if (plazo === "vencidas") return abierta && Boolean(tarea.limite) && tarea.limite < hoy;
  if (plazo === "hoy") return tarea.limite === hoy;
  if (plazo === "semana") return Boolean(tarea.limite) && tarea.limite >= hoy && tarea.limite <= sumarDias(hoy, 7);
  if (plazo === "sin") return !tarea.limite;
  return true;
}

export function duracionLegible(segundos) {
  const minutos = Math.floor(segundos / 60);
  return minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h ${minutos % 60} min`;
}
