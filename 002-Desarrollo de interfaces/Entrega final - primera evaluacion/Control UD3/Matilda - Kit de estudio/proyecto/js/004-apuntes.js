/** Biblioteca: una estantería de libretas con forma de libro; dentro de cada una, sus notas. */
import { nuevoId, siguienteNombre, simplificar } from "./001-datos.js";
import { $, crear, confirmar } from "./002-comun.js";

export function iniciarApuntes(app) {
  const abierto = { libreta: "", nota: "" };
  let area = "";                             // filtro de la estantería
  let busqueda = "";

  const todas = () => app.estado.materias.flatMap((m) => m.cuadernos.map((libreta) => ({ libreta, materia: m })));
  const actual = () => todas().find((x) => x.libreta.id === abierto.libreta);
  const notaActual = () => actual()?.libreta.notas.find((n) => n.id === abierto.nota);

  function abrir(libreta, nota = "") {
    abierto.libreta = libreta;
    app.estado.pizarra.ultimaLibreta = libreta;
    app.guardar();
    abierto.nota = nota || todas().find((x) => x.libreta.id === libreta)?.libreta.notas[0]?.id || "";
    pintar();
  }

  function cerrar() {
    abierto.libreta = abierto.nota = "";
    pintar();
  }

  /** Una libreta nueva ya trae su primera nota, para poder escribir al momento. */
  function nuevaLibreta() {
    const materia = app.estado.materias.find((m) => m.id === area) || app.estado.materias[0];
    const nota = { id: nuevoId("n"), nombre: "Nota 1", texto: "" };
    const libreta = { id: nuevoId("c"), nombre: siguienteNombre("Cuaderno", todas().map((x) => x.libreta)), notas: [nota] };
    materia.cuadernos.push(libreta);
    app.estado.pizarra.ultimaLibreta = libreta.id;
    abierto.libreta = libreta.id;
    abierto.nota = nota.id;
    app.cambio();
    $("#textoNota").focus();
  }

  function nuevaNota() {
    const lista = actual().libreta.notas;
    const nota = { id: nuevoId("n"), nombre: siguienteNombre("Nota", lista), texto: "" };
    lista.push(nota);
    abierto.nota = nota.id;
    app.cambio();
    $("#textoNota").focus();
  }

  $("#nuevaNota").addEventListener("click", nuevaNota);
  $("#volverEstante").addEventListener("click", cerrar);
  $("#buscarApuntes").addEventListener("input", (e) => { busqueda = simplificar(e.target.value.trim()); pintarEstante(); });

  $("#nombreCuaderno").addEventListener("change", (e) => {
    if (e.target.value.trim()) actual().libreta.nombre = e.target.value.trim();
    app.cambio();
  });
  $("#areaCuaderno").addEventListener("change", (e) => {
    const { libreta, materia } = actual();
    materia.cuadernos = materia.cuadernos.filter((c) => c !== libreta);
    app.estado.materias.find((m) => m.id === e.target.value).cuadernos.push(libreta);
    app.cambio();
  });
  $("#nombreNota").addEventListener("change", (e) => {
    if (e.target.value.trim()) notaActual().nombre = e.target.value.trim();
    app.cambio();
  });
  $("#textoNota").addEventListener("input", (e) => {
    const nota = notaActual();
    if (!nota) return;
    nota.texto = e.target.value;
    app.guardar();
    $("#guardado").textContent = "Guardado";
  });

  $("#borrarCuaderno").addEventListener("click", async () => {
    const { libreta, materia } = actual();
    if (!(await confirmar(`¿Eliminar «${libreta.nombre}» y sus ${libreta.notas.length} notas?`))) return;
    materia.cuadernos = materia.cuadernos.filter((c) => c !== libreta);
    abierto.libreta = abierto.nota = "";
    app.cambio();
  });
  $("#borrarNota").addEventListener("click", async () => {
    const nota = notaActual();
    if (!nota || !(await confirmar(`¿Eliminar «${nota.nombre}»?`))) return;
    const { libreta } = actual();
    libreta.notas = libreta.notas.filter((n) => n !== nota);
    abierto.nota = libreta.notas[0]?.id || "";
    app.cambio();
  });

  const encaja = (...textos) => !busqueda || textos.some((t) => simplificar(t).includes(busqueda));

  function pintarEstante() {
    if (area && !app.estado.materias.some((m) => m.id === area)) area = "";
    const chip = (id, nombre, color) => {
      const boton = crear("button", { type: "button", class: "chip", "aria-pressed": String(area === id),
        onclick: () => { area = id; pintarEstante(); } });
      if (color) boton.append(crear("span", { class: "color-materia", style: `background:${color}` }));
      boton.append(nombre);
      return boton;
    };
    $("#filtroAreas").hidden = app.estado.materias.length < 2; // con una sola área no hay nada que filtrar
    $("#filtroAreas").replaceChildren(chip("", "Todas"), ...app.estado.materias.map((m) => chip(m.id, m.nombre, m.color)));

    const libretas = todas().filter(({ libreta, materia }) => (!area || materia.id === area)
      && encaja(libreta.nombre, ...libreta.notas.flatMap((n) => [n.nombre, n.texto])));
    const libros = libretas.map(({ libreta, materia }) => {
      const total = libreta.notas.length;
      return crear("li", {}, crear("button", { type: "button", class: "libro", style: `--lomo:${materia.color}`, "data-id": libreta.id,
        "aria-label": `Abrir ${libreta.nombre}, área ${materia.nombre}, ${total} notas`, onclick: () => abrir(libreta.id) },
        crear("span", { class: "etiqueta" }, crear("strong", {}, libreta.nombre), crear("small", {}, materia.nombre)),
        crear("span", { class: "cuenta" }, `${total} ${total === 1 ? "nota" : "notas"}`)));
    });
    // El hueco para crear va el primero: se ve sin buscarlo.
    if (!busqueda) {
      libros.unshift(crear("li", {}, crear("button", { type: "button", class: "libro nuevo", id: "nuevoCuaderno", onclick: nuevaLibreta },
        crear("span", { class: "mas", "aria-hidden": "true" }, "+"), "Nueva libreta")));
    }
    $("#libros").replaceChildren(...libros);
    $("#sinResultados").hidden = !(busqueda && !libretas.length);
  }

  function pintar() {
    if (abierto.libreta && !actual()) abierto.libreta = abierto.nota = "";
    $("#estante").hidden = Boolean(abierto.libreta);
    $("#libretaAbierta").hidden = !abierto.libreta;
    pintarEstante();
    const libreta = actual();
    if (!libreta) return;

    const nota = notaActual();
    $("#nombreCuaderno").value = libreta.libreta.nombre;
    $("#areaCuaderno").replaceChildren(...app.estado.materias.map((m) => crear("option", { value: m.id }, m.nombre)));
    $("#areaCuaderno").value = libreta.materia.id;
    $("#listaNotas").replaceChildren(...(libreta.libreta.notas.length ? libreta.libreta.notas.map((n) =>
      crear("li", {}, crear("button", { type: "button", "aria-current": String(n.id === abierto.nota),
        onclick: () => abrir(abierto.libreta, n.id) }, n.nombre)))
      : [crear("li", { class: "vacio" }, "Una libreta en blanco, llena de posibilidades.")]));
    $("#hojaNota").hidden = !nota;
    $("#sinNota").hidden = Boolean(nota);
    if (nota) {
      $("#nombreNota").value = nota.nombre;
      $("#textoNota").value = nota.texto;
      $("#guardado").textContent = "Se guarda solo";
    }
  }

  /** Abre la última que se usó; si ya no existe, deja a la vista la estantería. */
  function abrirUltima() {
    const id = app.estado.pizarra.ultimaLibreta;
    if (todas().some((x) => x.libreta.id === id)) abrir(id);
  }

  return { pintar, abrir, cerrar, nuevaLibreta, abrirUltima };
}
