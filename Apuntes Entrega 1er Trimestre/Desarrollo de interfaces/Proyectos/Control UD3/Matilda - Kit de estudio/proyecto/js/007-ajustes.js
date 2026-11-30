/** Ajustes: perfil, apariencia, metas, áreas y copia de los datos. */
import { claveDia } from "../componentes/index.js";
import * as datos from "./001-datos.js";
import { datosDeMuestra } from "./008-muestra.js";
import { $, crear, avisar, confirmar } from "./002-comun.js";

export function iniciarAjustes(app) {
  const formulario = $("#formAjustes");

  formulario.addEventListener("input", (e) => {
    if (e.target.name === "letra") $("#valorLetra").textContent = `${e.target.value} px`;
  });
  formulario.addEventListener("change", () => {
    const f = formulario.elements;
    app.estado.perfil.nombre = f.nombre.value.trim() || app.estado.perfil.nombre;
    Object.assign(app.estado.ajustes, {
      paleta: f.paleta.value, oscuro: f.oscuro.checked, letra: Number(f.letra.value),
      metaTareas: Math.max(1, Number(f.metaTareas.value) || 1), metaMinutos: Math.max(5, Number(f.metaMinutos.value) || 60),
      mostrarRachas: f.mostrarRachas.checked, mostrarLogros: f.mostrarLogros.checked
    });
    app.cambio();
  });
  formulario.addEventListener("submit", (e) => e.preventDefault());

  $("#formArea").addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = e.target.elements.area.value.trim();
    if (!nombre) return;
    if (app.estado.materias.some((m) => m.nombre.toLowerCase() === nombre.toLowerCase())) return avisar("Ya tienes un área con ese nombre.");
    app.estado.materias.push({ id: datos.nuevoId("m"), nombre, cuadernos: [],
      color: datos.COLORES_MATERIA[app.estado.materias.length % datos.COLORES_MATERIA.length] });
    e.target.reset();
    app.cambio();
  });

  function filaArea(materia) {
    const nombre = crear("input", { "aria-label": `Nombre del área ${materia.nombre}`, maxlength: "40" });
    nombre.value = materia.nombre;
    nombre.addEventListener("change", () => {
      const nuevo = nombre.value.trim();
      if (!nuevo) { nombre.value = materia.nombre; return; }
      // Las tareas guardan el nombre del área: se actualizan a la vez.
      for (const tarea of app.estado.tareas) if (tarea.materia === materia.nombre) tarea.materia = nuevo;
      materia.nombre = nuevo;
      app.cambio();
    });
    const color = crear("input", { type: "color", "aria-label": `Color del área ${materia.nombre}` });
    color.value = materia.color.toLowerCase();
    color.addEventListener("change", () => { materia.color = color.value; app.cambio(); });
    const borrar = crear("button", { type: "button", class: "peligro", "aria-label": `Eliminar área ${materia.nombre}`,
      onclick: async () => {
        if (!(await confirmar(`¿Eliminar el área «${materia.nombre}» y sus libretas? Las tareas se conservan.`))) return;
        for (const tarea of app.estado.tareas) if (tarea.materia === materia.nombre) tarea.materia = "";
        app.estado.materias = app.estado.materias.filter((m) => m !== materia);
        app.cambio();
      } }, "Eliminar");
    borrar.disabled = app.estado.materias.length === 1;
    return crear("li", {}, color, nombre, borrar);
  }

  $("#exportar").addEventListener("click", () => {
    const archivo = new Blob([JSON.stringify(app.estado, null, 2)], { type: "application/json" });
    const enlace = crear("a", { href: URL.createObjectURL(archivo), download: `matilda-${claveDia()}.json` });
    enlace.click();
    URL.revokeObjectURL(enlace.href);
    avisar("Copia descargada.");
  });
  $("#importar").addEventListener("change", async (e) => {
    const archivo = e.target.files[0];
    e.target.value = "";
    if (!archivo) return;
    let leido;
    try {
      leido = JSON.parse(await archivo.text());
      if (leido?.version !== 1) throw new Error("versión");
    } catch {
      return avisar("Ese archivo no es una copia de Matilda.");
    }
    if (!(await confirmar("Se sustituirán tus datos actuales por los de la copia.", "Sustituir"))) return;
    app.estado = datos.normalizar(leido);
    app.cambio();
  });
  $("#muestra").addEventListener("click", async () => {
    if (!(await confirmar("Se sustituirán tus datos actuales por datos inventados de ejemplo. Descarga antes una copia si quieres conservarlos.", "Cargar ejemplo"))) return;
    const apariencia = app.estado.ajustes;
    app.estado = datosDeMuestra(app.estado.perfil.nombre);
    app.estado.ajustes = apariencia; // se respeta cómo la tenías configurada
    datos.registrarAcceso(app.estado);
    app.cambio();
    avisar("Datos de ejemplo cargados.");
  });
  $("#borrarTodo").addEventListener("click", async () => {
    if (!(await confirmar("¿Borrar tareas, apuntes, rachas y ajustes? No se puede deshacer.", "Borrar todo"))) return;
    app.estado = datos.estadoInicial();
    app.guardar();
    sessionStorage.removeItem("matilda.dentro");
    location.reload();
  });

  function pintar() {
    const a = app.estado.ajustes;
    const f = formulario.elements;
    f.nombre.value = app.estado.perfil.nombre;
    for (const campo of ["paleta", "letra", "metaTareas", "metaMinutos"]) f[campo].value = a[campo];
    for (const campo of ["oscuro", "mostrarRachas", "mostrarLogros"]) f[campo].checked = a[campo];
    $("#valorLetra").textContent = `${a.letra} px`;
    $("#areas").replaceChildren(...app.estado.materias.map(filaArea));
  }

  return { pintar };
}
