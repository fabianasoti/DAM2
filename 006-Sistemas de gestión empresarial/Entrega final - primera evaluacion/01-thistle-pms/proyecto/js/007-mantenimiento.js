// Partes de mantenimiento (averías) y de limpieza

const PRIORIDADES = ["baja", "media", "alta", "urgente"]

async function vistaPartes(escenario, tipo) {
  vaciar(escenario)
  let estado = "abiertos"
  const titulo = tipo === "averia" ? "Averías" : "Limpieza"
  const cuerpo = h("tbody", {})
  const pestanas = h("div", { class: "fila-botones", style: "margin-bottom: 12px" })

  const cargar = async function () {
    const d = await api("007-mantenimiento.php?tipo=" + tipo + "&estado=" + estado)
    vaciar(cuerpo)
    d.partes.forEach(function (p) {
      const acciones = []
      if (d.puede_trabajar && p.estado === "pendiente") {
        acciones.push(h("button", { class: "btn pequeno secundario", type: "button", onclick: function () { trabajarParte("asignar", p.id) } }, "Asignarme"))
      }
      if (d.puede_trabajar && p.estado !== "resuelto") {
        acciones.push(" ", h("button", { class: "btn pequeno", type: "button", onclick: function () { trabajarParte("resolver", p.id) } }, "Resolver"))
      }
      cuerpo.append(h("tr", {},
        h("td", {}, h("strong", {}, p.habitacion || p.zona)), h("td", {}, p.elemento && p.elemento !== p.descripcion ? p.elemento + ": " + p.descripcion : p.descripcion),
        h("td", {}, h("span", { class: "badge b-" + p.prioridad }, p.prioridad)), h("td", {}, etiquetaEstado(p.estado)),
        h("td", {}, p.asignado || "—"), h("td", {}, fechaCorta(p.fecha_creacion)), h("td", {}, acciones)))
    })
    if (d.partes.length === 0) {
      cuerpo.append(h("tr", {}, h("td", { colspan: 7, class: "vacio" }, estado === "abiertos" ? "No hay partes abiertos." : "Todavía no hay partes resueltos.")))
    }
    document.querySelector("#estadoRegistros").textContent = d.partes.length + " partes"
    activarBuscador(cuerpo)
  }

  const pintarPestanas = function () {
    vaciar(pestanas)
    ;[["abiertos", "Abiertos"], ["resuelto", "Resueltos"]].forEach(function (p) {
      pestanas.append(h("button", {
        class: "btn pequeno" + (estado === p[0] ? "" : " secundario"), type: "button",
        onclick: function () { estado = p[0]; pintarPestanas(); cargar().catch(mostrarError) }
      }, p[1]))
    })
  }

  escenario.append(
    h("div", { class: "cabecera-vista" },
      h("div", {}, h("h2", {}, titulo), h("p", {}, tipo === "averia" ? "Las averías altas y urgentes bloquean la habitación hasta que se resuelven" : "Cada check-out genera un parte de limpieza; al resolverlo, la habitación queda disponible")),
      tipo === "averia" ? h("button", { class: "btn", type: "button", onclick: function () { abrirNuevaAveria(null) } }, "Avisar de una avería") : null),
    pestanas,
    h("div", { class: "tabla-caja" }, h("table", {},
      h("thead", {}, h("tr", {}, ["Lugar", "Descripción", "Prioridad", "Estado", "Asignado a", "Creado", ""].map(function (t) { return h("th", {}, t) }))), cuerpo)))
  pintarPestanas()
  await cargar()
}

// Asignarse un parte o resolverlo
async function trabajarParte(accion, id) {
  try {
    const r = await api("007-mantenimiento.php?accion=" + accion, { id: id })
    toast("exito", accion === "asignar" ? "Parte asignado" : "Parte resuelto", r.estado_habitacion === null ? "Zona común" : "La habitación queda " + r.estado_habitacion)
    recargarVista()
  } catch (error) { mostrarError(error) }
}

// Formulario para avisar de una avería (lo puede hacer cualquier empleado):
// en una habitación o en una zona común, eligiendo qué se ha estropeado
async function abrirNuevaAveria(habitacionId) {
  let catalogo
  try {
    catalogo = await api("007-mantenimiento.php?accion=catalogo")
  } catch (e) { mostrarError(e); return }

  const tipoLugar = h("select", {},
    h("option", { value: "habitacion" }, "Habitación"), h("option", { value: "zona" }, "Zona común"))
  const habitacion = h("select", { value: habitacionId || "" },
    h("option", { value: "" }, "Elige una habitación"),
    catalogo.habitaciones.map(function (x) { return h("option", { value: x.id }, x.numero + " · " + x.tipo) }))
  const zona = h("select", {}, h("option", { value: "" }, "Elige una zona"),
    catalogo.zonas.map(function (z) { return h("option", { value: z.id }, z.nombre) }))
  const campoHabitacion = h("label", {}, h("span", {}, "Habitación"), habitacion)
  const campoZona = h("label", { class: "oculto" }, h("span", {}, "Zona"), zona)
  tipoLugar.onchange = function () {
    campoHabitacion.classList.toggle("oculto", tipoLugar.value !== "habitacion")
    campoZona.classList.toggle("oculto", tipoLugar.value !== "zona")
  }

  // Desplegable con las cosas que se pueden estropear, agrupadas por categoría
  const categorias = []
  catalogo.elementos.forEach(function (e) { if (!categorias.includes(e.categoria)) { categorias.push(e.categoria) } })
  const elemento = h("select", {}, h("option", { value: "" }, "Otra cosa / no está en la lista"),
    categorias.map(function (c) {
      return h("optgroup", { label: c }, catalogo.elementos.filter(function (e) { return e.categoria === c })
        .map(function (e) { return h("option", { value: e.id }, e.nombre) }))
    }))

  // Buscador: sugiere mientras se escribe, por el nombre o por palabras relacionadas ("agua" -> grifo, cisterna...)
  const buscar = h("input", { type: "search", placeholder: "Escribe para buscar: agua, luz, puerta…", autocomplete: "off" })
  const sugerencias = h("div", { class: "sugerencias" })
  buscar.oninput = function () {
    vaciar(sugerencias)
    const texto = simplificar(buscar.value.trim())
    if (texto.length < 2) { return }
    const encontrados = catalogo.elementos.filter(function (e) {
      return simplificar(e.nombre + " " + e.palabras).split(" ").some(function (palabra) { return palabra.startsWith(texto) })
        || simplificar(e.nombre).includes(texto)
    }).slice(0, 8)
    if (encontrados.length === 0) {
      sugerencias.append(h("span", { class: "ayuda" }, "Nada parecido en la lista. Descríbelo en las aclaraciones."))
    }
    encontrados.forEach(function (e) {
      sugerencias.append(h("button", { type: "button", class: "sugerencia", onclick: function () {
        elemento.value = String(e.id)
        buscar.value = e.nombre
        vaciar(sugerencias)
      } }, e.nombre))
    })
  }

  const descripcion = h("textarea", { rows: 3, maxlength: 200, placeholder: "Aclaraciones: qué ocurre, dónde exactamente…" })
  const prioridad = h("select", { value: "media" }, PRIORIDADES.map(function (p) { return h("option", { value: p }, p) }))
  const error = h("p", { class: "error-form", role: "alert" })
  const guardar = h("button", { class: "btn", type: "button" }, "Registrar avería")

  guardar.onclick = async function () {
    error.textContent = ""
    guardar.disabled = true
    const enHabitacion = tipoLugar.value === "habitacion"
    try {
      const r = await api("007-mantenimiento.php?accion=crear", {
        habitacion_id: enHabitacion ? parseInt(habitacion.value) || 0 : 0,
        zona_id: enHabitacion ? 0 : parseInt(zona.value) || 0,
        elemento_id: parseInt(elemento.value) || 0,
        descripcion: descripcion.value, prioridad: prioridad.value })
      let nota = "Aviso registrado en la zona"
      if (r.estado_habitacion !== null) {
        nota = r.estado_habitacion === "mantenimiento" ? "La habitación queda bloqueada" : "La habitación sigue " + r.estado_habitacion
      }
      toast("exito", "Avería registrada", nota)
      cerrarPanel()
      recargarVista()
    } catch (e) {
      error.textContent = e.message
      guardar.disabled = false
    }
  }

  abrirPanel({
    etiqueta: "AVERÍA", titulo: "Avisar de una avería",
    cuerpo: h("div", { class: "form" },
      h("label", {}, h("span", {}, "Dónde"), tipoLugar), campoHabitacion, campoZona,
      h("label", {}, h("span", {}, "Buscar qué se ha estropeado"), buscar), sugerencias,
      h("label", {}, h("span", {}, "Qué se ha estropeado"), elemento),
      h("label", {}, h("span", {}, "Aclaraciones (opcional si eliges algo de la lista)"), descripcion),
      h("label", {}, h("span", {}, "Prioridad"), prioridad),
      h("p", { class: "ayuda" }, "En una habitación, las prioridades alta y urgente la bloquean para nuevas reservas."), error),
    pie: [h("button", { class: "btn secundario", type: "button", onclick: cerrarPanel }, "Cancelar"), guardar]
  })
}
