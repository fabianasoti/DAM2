/** Datos de muestra ficticios, con fechas calculadas a partir de hoy, para enseñar la aplicación. */
import { claveDia, sumarDias } from "../componentes/index.js";
import { estadoInicial, revisarLogros, COLORES_MATERIA } from "./001-datos.js";

export function datosDeMuestra(nombre = "Estudiante", hoy = claveDia()) {
  const estado = estadoInicial();
  const dia = (n) => sumarDias(hoy, n);
  estado.perfil.nombre = nombre;

  // Racha de entrada: los seis días anteriores seguidos y algunos sueltos antes.
  estado.accesos = [-20, -19, -16, -14, -13, -12, -11, -10, -6, -5, -4, -3, -2, -1].map(dia);

  const nota = (id, titulo, texto) => ({ id, nombre: titulo, texto });
  const libreta = (id, titulo, notas) => ({ id, nombre: titulo, notas });
  estado.materias = [
    { id: "estudios", nombre: "Estudios", color: COLORES_MATERIA[0], cuadernos: [
      libreta("c1", "Interfaces", [
        nota("n1", "Componentes", "Un componente reutilizable tiene propiedades con valores por defecto, métodos y eventos."),
        nota("n2", "Usabilidad", "Visibilidad del estado, consistencia y mensajes de error que expliquen qué hacer.")]),
      libreta("c2", "Inglés", [nota("n3", "Vocabulario", "deadline: fecha límite\nbrief: resumen del encargo\ndraft: borrador")])] },
    { id: "trabajo", nombre: "Trabajo", color: COLORES_MATERIA[2], cuadernos: [
      libreta("c3", "Reuniones", [nota("n4", "Lunes", "Revisar el calendario del mes y repartir las tareas.")])] },
    { id: "personal", nombre: "Proyecto personal", color: COLORES_MATERIA[1], cuadernos: [
      libreta("c4", "Huerto en casa", [nota("n5", "Ideas", "Albahaca junto a la ventana. Regar por la mañana.")])] }
  ];

  const tarea = (id, titulo, materia, limite, columna, completada = "") =>
    ({ id, titulo, materia, limite: limite === null ? "" : dia(limite), estado: columna, completada: completada === "" ? "" : dia(completada) });
  estado.tareas = [
    tarea("t1", "Preparar la presentación del módulo", "Estudios", 2, "curso"),
    tarea("t2", "Repasar para el examen de inglés", "Estudios", 5, "pendiente"),
    tarea("t3", "Enviar el informe semanal", "Trabajo", 0, "pendiente"),
    tarea("t4", "Ordenar los archivos del proyecto", "Trabajo", null, "pendiente"),
    tarea("t5", "Comprar semillas y tierra", "Proyecto personal", 9, "pendiente"),
    tarea("t6", "Diseñar el boceto de la interfaz", "Estudios", 3, "curso"),
    tarea("t7", "Entregar el ejercicio de componentes", "Estudios", -1, "hecho", -2),
    tarea("t8", "Actualizar el currículum", "Trabajo", -3, "hecho", -3),
    tarea("t9", "Planificar la semana", "Proyecto personal", 0, "hecho", 0),
    tarea("t10", "Leer el tema de accesibilidad", "Estudios", -5, "hecho", -6)
  ];
  for (const t of estado.tareas.filter((t) => t.estado === "hecho")) estado.plazos[t.id] = { dia: t.completada, enPlazo: t.completada <= t.limite };

  estado.eventos = [
    { id: "e1", fecha: dia(1), hora: "10:00", titulo: "Tutoría" },
    { id: "e2", fecha: dia(3), hora: "17:30", titulo: "Reunión de equipo" },
    { id: "e3", fecha: dia(6), hora: "", titulo: "Entrega del trimestre" },
    { id: "e4", fecha: dia(-4), hora: "12:00", titulo: "Revisión médica" }
  ];

  // Bloques de concentración de las dos últimas semanas.
  const bloques = [[-13, 25, "estudios", "pomodoro", "t10"], [-11, 52, "trabajo", "52-17", "t8"], [-10, 25, "estudios", "pomodoro", ""],
    [-6, 90, "estudios", "profundo", "t10"], [-5, 40, "personal", "flowtime", ""], [-4, 25, "trabajo", "pomodoro", "t8"],
    [-3, 52, "trabajo", "52-17", "t8"], [-2, 50, "estudios", "personalizado", "t7"], [-1, 25, "estudios", "pomodoro", "t1"],
    [-1, 35, "personal", "flowtime", "t5"], [0, 25, "estudios", "pomodoro", "t1"], [0, 25, "estudios", "pomodoro", "t6"]];
  estado.sesiones = bloques.map(([n, minutos, materia, metodo, t]) => ({ dia: dia(n), segundos: minutos * 60, materia, metodo, tarea: t }));
  [18, 0, 42, 65, 30, 0, 0, 95, 55, 38, 70, 88, 76, 12].forEach((minutos, i) => {
    if (minutos) estado.tiempo[dia(i - 13)] = minutos * 60;
  });

  revisarLogros(estado, hoy); // ya conseguidos: no saltan los avisos al cargar
  return estado;
}
