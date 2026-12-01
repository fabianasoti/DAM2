/** Agenda: calendario del mes con tareas (por su fecha límite) y citas. */
import { claveDia, desdeClave, sumarDias } from "../componentes/index.js";
import { nuevoId } from "./001-datos.js";
import { $, crear } from "./002-comun.js";

export function iniciarAgenda(app) {
  let elegido = claveDia();
  let mes = desdeClave(elegido);

  function cambiarMes(salto) {
    mes = new Date(mes.getFullYear(), mes.getMonth() + salto, 1, 12);
    pintar();
  }
  $("#mesAnterior").addEventListener("click", () => cambiarMes(-1));
  $("#mesSiguiente").addEventListener("click", () => cambiarMes(1));
  $("#mesHoy").addEventListener("click", () => { elegido = claveDia(); mes = desdeClave(elegido); pintar(); });

  $("#formCita").addEventListener("submit", (evento) => {
    evento.preventDefault();
    const formulario = evento.target;
    const titulo = formulario.elements.titulo.value.trim();
    if (!titulo) return;
    app.estado.eventos.push({ id: nuevoId("e"), fecha: elegido, hora: formulario.elements.hora.value, titulo });
    formulario.reset();
    app.cambio();
  });

  function citasDe(dia) {
    return app.estado.eventos.filter((e) => e.fecha === dia).sort((a, b) => a.hora.localeCompare(b.hora));
  }
  const tareasDe = (dia) => app.estado.tareas.filter((t) => t.limite === dia);

  function pintar() {
    const titulo = mes.toLocaleDateString("es-ES", { month: "long", year: "numeric" });
    $("#tituloMes").textContent = titulo.charAt(0).toUpperCase() + titulo.slice(1);
    const primero = claveDia(new Date(mes.getFullYear(), mes.getMonth(), 1, 12));
    const inicio = sumarDias(primero, -((desdeClave(primero).getDay() + 6) % 7));

    const celdas = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => crear("span", { class: "nombre-dia" }, d));
    for (let i = 0; i < 42; i += 1) {
      const dia = sumarDias(inicio, i);
      const fecha = desdeClave(dia);
      const cosas = [...citasDe(dia).map((e) => ["punto", e.titulo]), ...tareasDe(dia).map((t) => ["punto tarea", t.titulo])];
      const celda = crear("button", { type: "button", "data-dia": dia, "aria-pressed": String(dia === elegido),
        "aria-label": `${fecha.toLocaleDateString("es-ES", { day: "numeric", month: "long" })}, ${cosas.length} anotaciones`,
        onclick: () => { elegido = dia; pintar(); } }, String(fecha.getDate()));
      if (fecha.getMonth() !== mes.getMonth()) celda.classList.add("fuera");
      if (dia === claveDia()) celda.classList.add("es-hoy");
      for (const [clase, texto] of cosas.slice(0, 3)) celda.append(crear("span", { class: clase }, texto));
      celdas.push(celda);
    }
    $("#calendario").replaceChildren(...celdas);

    $("#tituloDia").textContent = desdeClave(elegido).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
    const filas = [
      ...citasDe(elegido).map((e) => crear("li", {}, `${e.hora || "Todo el día"} · ${e.titulo}`,
        crear("button", { type: "button", "aria-label": `Eliminar cita ${e.titulo}`,
          onclick: () => { app.estado.eventos = app.estado.eventos.filter((x) => x.id !== e.id); app.cambio(); } }, "✕"))),
      ...tareasDe(elegido).map((t) => crear("li", {}, `Tarea: ${t.titulo}`, crear("small", {}, t.estado === "hecho" ? "hecha" : "pendiente")))
    ];
    $("#listaDia").replaceChildren(...(filas.length ? filas : [crear("li", { class: "vacio" }, "Día libre de citas y tareas.")]));
  }

  return { pintar };
}
