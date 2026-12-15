/**
 * Los informes de Matilda: de dónde salen los datos y cómo se presentan.
 * Cada definición usa el generador de informes de la carpeta informes/ (Pliego).
 */
import { claveDia, sumarDias, desdeClave } from "../componentes/index.js";
import { METODOS } from "../componentes/index.js";
import * as datos from "./001-datos.js";

const SIN_AREA = { es: "Sin área", en: "No area" };

const nombreArea = (estado, id) => estado.materias.find((m) => m.id === id)?.nombre || "—";

/** Lunes de la semana de un día, como "AAAA-MM-DD". */
export function lunesDe(dia) {
  const retraso = (desdeClave(dia).getDay() + 6) % 7;
  return sumarDias(dia, -retraso);
}

const FILTRO_AREA = { id: "area", tipo: "seleccion", campo: "area", titulo: { es: "Área", en: "Area" }, ayuda: "informe-area" };

export const ACTIVIDAD = {
  id: "actividad",
  titulo: { es: "Actividad de concentración", en: "Focus activity" },
  descripcion: { es: "Los bloques de concentración que has terminado, por área.", en: "The focus blocks you have completed, by area." },
  fuente: (estado) => estado.sesiones.map((s) => ({
    dia: s.dia, area: nombreArea(estado, s.materia),
    tarea: estado.tareas.find((t) => t.id === s.tarea)?.titulo || "—",
    metodo: s.metodo, minutos: Math.round(s.segundos / 60)
  })),
  filtros: [{ id: "fechas", tipo: "rango", campo: "dia", titulo: { es: "Fecha", en: "Date" }, ayuda: "informe-fechas" }, FILTRO_AREA],
  columnas: [
    { campo: "dia", titulo: { es: "Fecha", en: "Date" }, tipo: "fecha" },
    { campo: "tarea", titulo: { es: "Tarea", en: "Task" }, tipo: "texto" },
    { campo: "metodo", titulo: { es: "Método", en: "Method" }, tipo: "texto",
      valores: Object.fromEntries(Object.entries(METODOS).map(([clave, m]) => [clave, { es: m.nombre, en: { pomodoro: "Pomodoro", "52-17": "52 / 17", profundo: "Deep block", flowtime: "Flowtime", personalizado: "Custom" }[clave] }])) },
    { campo: "minutos", titulo: { es: "Minutos", en: "Minutes" }, tipo: "minutos", total: "suma" }
  ],
  agrupar: { campo: "area", titulo: { es: "Área", en: "Area" } },
  orden: { campo: "dia" },
  grafico: { tipo: "barras", por: "grupo", valor: "minutos", titulo: { es: "Minutos de concentración por área", en: "Focus minutes by area" },
    // Con una sola área, el desglose útil es el tiempo por día.
    alternativa: { por: "dia", titulo: { es: "Minutos de concentración por día", en: "Focus minutes per day" } } }
};

const ESTADOS = { pendiente: { es: "Por hacer", en: "To do" }, curso: { es: "En curso", en: "In progress" }, hecho: { es: "Hecho", en: "Done" } };
const PLAZOS = {
  enPlazo: { es: "Hecha en plazo", en: "Done on time" }, tarde: { es: "Hecha fuera de plazo", en: "Done late" },
  abierta: { es: "Abierta", en: "Open" }, vencida: { es: "Vencida", en: "Overdue" }, sinFecha: { es: "Sin fecha límite", en: "No deadline" }
};

export const TAREAS = {
  id: "tareas",
  titulo: { es: "Estado de las tareas", en: "Task status" },
  descripcion: { es: "Tus tareas según en qué punto están y si van en plazo.", en: "Your tasks by progress, and whether they are on time." },
  fuente: (estado, hoy = claveDia()) => estado.tareas.map((t) => {
    let plazo = "sinFecha";
    if (t.limite) {
      if (t.estado === "hecho") plazo = t.completada <= t.limite ? "enPlazo" : "tarde";
      else plazo = t.limite < hoy ? "vencida" : "abierta";
    } else if (t.estado === "hecho") plazo = "enPlazo";
    return { titulo: t.titulo, area: t.materia || "—", limite: t.limite || "", estado: t.estado, completada: t.completada || "", plazo };
  }),
  filtros: [{ id: "fechas", tipo: "rango", campo: "limite", titulo: { es: "Fecha límite", en: "Deadline" }, ayuda: "informe-fechas" }, FILTRO_AREA,
    { id: "estado", tipo: "seleccion", campo: "estado", titulo: { es: "Estado", en: "Status" }, ayuda: "informe-estado", opciones: Object.entries(ESTADOS).map(([valor, titulo]) => ({ valor, titulo })) }],
  columnas: [
    { campo: "titulo", titulo: { es: "Tarea", en: "Task" }, tipo: "texto" },
    { campo: "area", titulo: { es: "Área", en: "Area" }, tipo: "texto" },
    { campo: "limite", titulo: { es: "Fecha límite", en: "Deadline" }, tipo: "fecha" },
    { campo: "completada", titulo: { es: "Terminada", en: "Completed" }, tipo: "fecha" },
    { campo: "plazo", titulo: { es: "Plazo", en: "Timing" }, tipo: "texto", valores: PLAZOS }
  ],
  agrupar: { campo: "estado", titulo: { es: "Estado", en: "Status" }, orden: ["pendiente", "curso", "hecho"], valores: ESTADOS },
  orden: { campo: "limite" },
  grafico: { tipo: "sectores", por: "grupo", valor: "cuenta", titulo: { es: "Tareas por estado", en: "Tasks by status" },
    // Con un solo estado, un anillo entero no cuenta nada: se muestra cómo van de plazo.
    alternativa: { tipo: "barras", por: "plazo", titulo: { es: "Tareas por plazo", en: "Tasks by deadline" } } }
};

export const DIARIO = {
  id: "diario",
  titulo: { es: "Actividad día a día", en: "Day-by-day activity" },
  descripcion: { es: "Tiempo con Matilda, tiempo de concentración y tareas terminadas cada día.", en: "Time in Matilda, focus time and tasks completed each day." },
  fuente: (estado) => {
    const dias = new Set([...Object.keys(estado.tiempo), ...estado.sesiones.map((s) => s.dia), ...estado.tareas.map((t) => t.completada).filter(Boolean)]);
    return [...dias].sort().map((dia) => ({
      dia, semana: lunesDe(dia),
      enApp: Math.round((estado.tiempo[dia] || 0) / 60),
      enfoque: Math.round(estado.sesiones.filter((s) => s.dia === dia).reduce((a, s) => a + s.segundos, 0) / 60),
      hechas: estado.tareas.filter((t) => t.completada === dia).length
    }));
  },
  filtros: [{ id: "fechas", tipo: "rango", campo: "dia", titulo: { es: "Fecha", en: "Date" }, ayuda: "informe-fechas" }],
  columnas: [
    { campo: "dia", titulo: { es: "Día", en: "Day" }, tipo: "fecha" },
    { campo: "enApp", titulo: { es: "En la app", en: "In the app" }, tipo: "minutos", total: "suma" },
    { campo: "enfoque", titulo: { es: "Concentración", en: "Focus" }, tipo: "minutos", total: "suma" },
    { campo: "hechas", titulo: { es: "Tareas hechas", en: "Tasks done" }, tipo: "numero", total: "suma" }
  ],
  agrupar: { campo: "semana", tipo: "fecha", titulo: { es: "Semana del", en: "Week of" } },
  orden: { campo: "dia" },
  grafico: { tipo: "lineas", por: "dia", valor: "enfoque", titulo: { es: "Minutos de concentración por día", en: "Focus minutes per day" } }
};

/** Los tres juntos, como subinformes con los mismos filtros. */
export const COMPLETO = {
  id: "completo",
  titulo: { es: "Informe completo de Matilda", en: "Full Matilda report" },
  descripcion: { es: "Actividad, tareas y evolución diaria en un solo documento.", en: "Activity, tasks and daily progress in a single document." },
  informes: [ACTIVIDAD, TAREAS, DIARIO]
};

