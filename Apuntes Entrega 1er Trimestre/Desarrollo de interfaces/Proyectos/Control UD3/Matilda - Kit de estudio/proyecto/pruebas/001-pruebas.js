/** Pruebas unitarias de los componentes. Las ejecuta pruebas.html. */
import { Reloj, formatearReloj, claveDia, sumarDias, rachaActual, mejorRacha } from "../componentes/index.js";
import { cargar, guardar, estadoInicial, siguienteNombre, rachaPlazos, registrarSesion, revisarLogros, coincideTarea, tiempoPorTarea } from "../js/001-datos.js";

export const pruebas = [];
const prueba = (grupo, nombre, funcion) => pruebas.push({ grupo, nombre, funcion });

function igual(real, esperado) {
  const a = JSON.stringify(real);
  const b = JSON.stringify(esperado);
  if (a !== b) throw new Error(`se esperaba ${b} y llegó ${a}`);
}

/** Monta un componente en la página, lo prueba y lo quita. */
function con(etiqueta, atributos, funcion) {
  const elemento = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos)) elemento.setAttribute(k, v);
  document.body.append(elemento);
  try { funcion(elemento, elemento.shadowRoot); } finally { elemento.remove(); }
}

function eventos(elemento, nombre) {
  const lista = [];
  elemento.addEventListener(nombre, (e) => lista.push(e.detail));
  return lista;
}

const relojFalso = () => { let t = 0; const r = () => t; r.pasar = (s) => { t += s * 1000; }; return r; };

/* ---------- Reloj ---------- */
prueba("Reloj", "por defecto es un pomodoro de 25 minutos", () => {
  const r = new Reloj();
  igual([r.metodo, r.segundos(), r.ciclos], ["pomodoro", 1500, 4]);
});
prueba("Reloj", "cuenta atrás con la hora real y respeta la pausa", () => {
  const t = relojFalso();
  const r = new Reloj({}, t);
  r.iniciar(); t.pasar(60); r.pausar(); t.pasar(500);
  igual(r.segundos(), 1440);
});
prueba("Reloj", "el cuarto bloque da descanso largo", () => {
  const r = new Reloj();
  for (let i = 0; i < 3; i += 1) { r.avanzar(); r.avanzar(); }
  r.avanzar();
  igual([r.fase, r.segundos()], ["descanso-largo", 900]);
});
prueba("Reloj", "en flowtime descansa la quinta parte", () => {
  const t = relojFalso();
  const r = new Reloj({ metodo: "flowtime" }, t);
  r.iniciar(); t.pasar(3000);
  igual(r.segundos(), 3000);
  r.avanzar();
  igual(r.segundos(), 600);
});
prueba("Reloj", "ignora minutos no válidos", () => {
  igual(new Reloj({ metodo: "personalizado", trabajo: -3, descanso: "x" }).segundos(), 1800);
});
prueba("Reloj", "formatea con y sin horas", () => igual([formatearReloj(65), formatearReloj(3725)], ["01:05", "1:02:05"]));

/* ---------- Componentes ---------- */
prueba("mt-temporizador", "usa valores por defecto", () => con("mt-temporizador", {}, (e, s) => {
  igual([e.metodo, e.enMarcha, s.querySelector(".cifra").textContent], ["pomodoro", false, "25:00"]);
}));
prueba("mt-temporizador", "iniciar y pausar lanzan sus eventos", () => con("mt-temporizador", {}, (e) => {
  const inicio = eventos(e, "mt-inicio");
  const pausa = eventos(e, "mt-pausa");
  e.iniciar(); e.iniciar(); e.pausar();
  igual([inicio.length, pausa.length], [1, 1]);
}));
prueba("mt-temporizador", "saltar avisa de la fase terminada", () => con("mt-temporizador", {}, (e) => {
  const fases = eventos(e, "mt-fase");
  e.saltar();
  igual([fases[0].fase, fases[0].siguiente], ["trabajo", "descanso"]);
}));
prueba("mt-temporizador", "cambiar atributos cambia el tiempo", () => con("mt-temporizador", { metodo: "personalizado", trabajo: "2" }, (e) => {
  igual(e.segundos, 120);
}));

prueba("mt-anillo", "valores por defecto 0 de 100", () => con("mt-anillo", {}, (e) => igual([e.valor, e.maximo, e.porcentaje], [0, 100, 0])));
prueba("mt-anillo", "no pasa del 100 % y avisa al completar una vez", () => con("mt-anillo", { maximo: "2" }, (e) => {
  e.valor = 0;
  const completos = eventos(e, "mt-completo");
  e.incrementar(); e.incrementar(); e.incrementar();
  igual([e.porcentaje, completos.length], [100, 1]);
}));
prueba("mt-anillo", "es accesible como barra de progreso", () => con("mt-anillo", { valor: "1", maximo: "4" }, (e, s) => {
  igual(s.querySelector("[role=progressbar]").getAttribute("aria-valuenow"), "1");
}));

prueba("Fechas", "la racha sigue si hoy aún no cuenta", () => igual(rachaActual(["2026-11-28", "2026-11-29"], "2026-11-30"), 2));
prueba("Fechas", "un hueco corta la racha", () => igual(mejorRacha(["2026-10-31", "2026-11-01", "2026-11-03"]), 2));
prueba("mt-racha", "pinta 7 días por semana y marca", () => con("mt-racha", { semanas: "2", hoy: "2026-11-30" }, (e, s) => {
  igual(s.querySelectorAll(".dia").length, 14);
  e.marcar();
  igual([e.actual, s.querySelectorAll(".dia.hecho").length], [1, 1]);
}));
prueba("mt-racha", "pulsar un día lanza mt-dia", () => con("mt-racha", { hoy: "2026-11-30" }, (e, s) => {
  const dias = eventos(e, "mt-dia");
  s.querySelector('[data-dia="2026-11-30"]').click();
  igual(dias, [{ dia: "2026-11-30", hecho: false }]);
}));

prueba("mt-insignia", "se desbloquea una sola vez al llegar a la meta", () => con("mt-insignia", { meta: "3" }, (e) => {
  const avisos = eventos(e, "mt-desbloqueada");
  e.progreso = 3; e.progreso = 4;
  igual([e.conseguida, avisos.length, e.desbloquear()], [true, 1, false]);
}));
prueba("mt-insignia", "el texto no se interpreta como HTML", () => con("mt-insignia", { nombre: "<img src=x>" }, (e, s) => {
  igual([s.querySelector("img"), s.querySelector("strong").textContent], [null, "<img src=x>"]);
}));

prueba("mt-kanban", "tiene tres columnas vacías", () => con("mt-kanban", {}, (e, s) => {
  igual([s.querySelectorAll(".columna").length, e.tareas.length], [3, 0]);
}));
prueba("mt-kanban", "no añade tareas sin título", () => con("mt-kanban", {}, (e) => igual(e.anadir({ titulo: "   " }), null)));
prueba("mt-kanban", "mover a hecho dice si llegó en plazo", () => con("mt-kanban", { hoy: "2026-11-30" }, (e) => {
  const hechas = eventos(e, "mt-completada");
  const a = e.anadir({ titulo: "A", limite: "2026-11-30" });
  const b = e.anadir({ titulo: "B", limite: "2026-11-29" });
  e.mover(a.id, "hecho"); e.mover(b.id, "hecho");
  igual(hechas.map((h) => h.enPlazo), [true, false]);
}));
prueba("mt-kanban", "el botón de flecha mueve la tarjeta", () => con("mt-kanban", {}, (e, s) => {
  e.anadir({ titulo: "A" });
  s.querySelector('[title="Mover adelante"]').click();
  igual(e.tareas[0].estado, "curso");
}));
prueba("mt-kanban", "eliminar se puede cancelar desde fuera", () => con("mt-kanban", {}, (e, s) => {
  e.anadir({ titulo: "A" });
  e.addEventListener("mt-antes-eliminar", (ev) => ev.preventDefault());
  s.querySelector('[title="Eliminar"]').click();
  igual(e.tareas.length, 1);
}));

prueba("mt-temporizador", "elegir método con su tarjeta explica para qué sirve", () => con("mt-temporizador", {}, (e, s) => {
  const cambios = eventos(e, "mt-metodo");
  s.querySelector('[data-metodo="flowtime"]').click();
  igual([e.metodo, cambios.length, e.shadowRoot.querySelector(".ideal").textContent.startsWith("Ideal para")], ["flowtime", 1, true]);
}));
prueba("mt-kanban", "el filtro oculta tarjetas sin borrarlas", () => con("mt-kanban", {}, (e, s) => {
  e.anadir({ titulo: "Informe" }); e.anadir({ titulo: "Examen" });
  e.filtro = (t) => t.titulo === "Informe";
  igual([s.host.shadowRoot.querySelectorAll(".tarjeta").length, e.tareas.length], [1, 2]);
  e.filtro = null;
  igual(s.host.shadowRoot.querySelectorAll(".tarjeta").length, 2);
}));
prueba("mt-kanban", "muestra la etiqueta de cada tarjeta", () => con("mt-kanban", {}, (e, s) => {
  const t = e.anadir({ titulo: "Resumen" });
  e.etiquetas = { [t.id]: "25 min dedicados" };
  igual(s.querySelector(".extra").textContent, "25 min dedicados");
}));

/* ---------- Datos de la aplicación ---------- */
const memoria = (inicial = null) => { let v = inicial; return { getItem: () => v, setItem: (k, x) => { v = x; } }; };

prueba("Datos", "lo guardado se recupera", () => {
  const a = memoria();
  const estado = estadoInicial();
  estado.perfil.nombre = "Ana";
  guardar(estado, a);
  igual(cargar(a).perfil.nombre, "Ana");
});
prueba("Datos", "un guardado roto no rompe la app", () => {
  igual([cargar(memoria("{no")).materias.length, cargar(memoria('{"tareas":5,"materias":[]}')).materias.length], [1, 1]);
});
prueba("Datos", "nombres por defecto correlativos", () => {
  igual(siguienteNombre("Nota", [{ nombre: "Nota 1" }, { nombre: "Nota 4" }, { nombre: "Resumen" }]), "Nota 5");
});
prueba("Datos", "una tarea vencida sin hacer corta la racha de plazos", () => {
  const estado = estadoInicial();
  estado.plazos = { a: { dia: "2026-11-20", enPlazo: true }, b: { dia: "2026-11-29", enPlazo: true } };
  estado.tareas = [{ id: "c", estado: "pendiente", limite: "2026-11-25" }];
  igual(rachaPlazos(estado, "2026-11-30"), { actual: 1, mejor: 1 });
});
prueba("Datos", "menos de un minuto no cuenta y los logros no se repiten", () => {
  const estado = estadoInicial();
  igual(registrarSesion(estado, { segundos: 20 }), false);
  registrarSesion(estado, { segundos: 3600 });
  igual([revisarLogros(estado).map((l) => l.id), revisarLogros(estado)], [["hora1"], []]);
});
prueba("Datos", "busca sin tildes y filtra por plazo", () => {
  const t = { titulo: "Presentación del módulo", materia: "Trabajo", limite: "2026-12-02", estado: "pendiente" };
  igual([coincideTarea(t, { texto: "presentacion" }), coincideTarea(t, { area: "Otra" }),
    coincideTarea(t, { plazo: "semana" }, "2026-11-30"), coincideTarea(t, { plazo: "vencidas" }, "2026-11-30")], [true, false, true, false]);
});
prueba("Datos", "suma el tiempo dedicado a cada tarea", () => {
  const estado = estadoInicial();
  registrarSesion(estado, { segundos: 600, tarea: "a" }); registrarSesion(estado, { segundos: 300, tarea: "a" });
  igual(tiempoPorTarea(estado), { a: 900 });
});
prueba("Datos", "los días usan la hora local", () => {
  igual([claveDia(new Date(2026, 0, 5, 0, 30)), sumarDias("2026-02-28", 1)], ["2026-01-05", "2026-03-01"]);
});

export function ejecutar() {
  return pruebas.map(({ grupo, nombre, funcion }) => {
    try { funcion(); return { grupo, nombre, bien: true }; } catch (error) { return { grupo, nombre, bien: false, error: error.message }; }
  });
}
