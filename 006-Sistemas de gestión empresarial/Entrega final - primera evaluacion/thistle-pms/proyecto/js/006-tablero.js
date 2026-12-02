// Tablero de recepción: plano de habitaciones por color de estado, llegadas y salidas de hoy,
// y calendario de ocupación de los próximos días.

const ESTADOS_HABITACION = [
  { id: "disponible", texto: "Disponibles" },
  { id: "ocupada", texto: "Ocupadas" },
  { id: "sucia", texto: "Sucias" },
  { id: "mantenimiento", texto: "En mantenimiento" }
]

// Reserva que se está arrastrando en el calendario
let arrastrando = null

async function vistaTablero(escenario) {
  const datos = await api("006-tablero.php?dias=14")
  vaciar(escenario)
  const veReservas = RECEPCION.includes(usuario.rol)
  let estadoDestacado = null    // si se pulsa una etiqueta, solo se destacan esas habitaciones
  const losHabitaciones = []

  // Cabecera y etiquetas con el recuento de cada estado
  const leyenda = h("div", { class: "leyenda" })
  const pintarLeyenda = function () {
    vaciar(leyenda)
    ESTADOS_HABITACION.forEach(function (e) {
      leyenda.append(h("button", {
        class: "chip" + (estadoDestacado && estadoDestacado !== e.id ? " apagado" : ""), type: "button",
        title: "Pulsa para destacar estas habitaciones",
        onclick: function () { estadoDestacado = estadoDestacado === e.id ? null : e.id; pintarLeyenda(); destacar() }
      }, h("span", { class: "punto " + e.id }), h("strong", {}, datos.resumen[e.id]), e.texto))
    })
  }
  const destacar = function () {
    losHabitaciones.forEach(function (b) { b.nodo.classList.toggle("apagada", estadoDestacado !== null && b.estado !== estadoDestacado) })
  }

  escenario.append(h("div", { class: "cabecera-vista" },
    h("div", {}, h("h2", {}, "Tablero"), h("p", {}, fechaCorta(datos.hoy) + " · " + datos.habitaciones.length + " habitaciones")),
    h("button", { class: "btn secundario", type: "button", onclick: function () { abrirNuevaAveria(null) } }, "Avisar de avería")))
  pintarLeyenda()
  escenario.append(leyenda)

  // Plano: una fila por planta
  const plano = h("div", {})
  const plantas = {}
  datos.habitaciones.forEach(function (hab) {
    if (!plantas[hab.planta]) { plantas[hab.planta] = [] }
    plantas[hab.planta].push(hab)
  })
  Object.keys(plantas).sort().forEach(function (planta) {
    const fila = h("div", { class: "habitaciones" })
    plantas[planta].forEach(function (hab) {
      const detalle = hab.huesped ? hab.huesped.split(",")[0] : hab.tipo
      const casilla = h("button", {
        type: "button", class: "hab " + hab.estado,
        title: "Habitación " + hab.numero + " · " + hab.tipo + " · " + hab.estado,
        onclick: function () { abrirHabitacion(hab, datos) }
      }, h("strong", {}, hab.numero), h("small", {}, detalle),
        (hab.averias > 0 || hab.limpiezas > 0) ? h("span", { class: "aviso", title: "Tiene partes de trabajo abiertos" }) : null)
      if (veReservas) { arrastreEnPlano(casilla, hab) }
      losHabitaciones.push({ nodo: casilla, estado: hab.estado })
      fila.append(casilla)
    })
    plano.append(h("div", { class: "planta" }, h("span", {}, "Planta " + planta), fila))
  })

  // Columna lateral: llegadas y salidas de hoy (solo recepción)
  const lateral = h("div", { class: "lateral" })
  if (veReservas) {
    lateral.append(h("div", { class: "tarjeta" }, h("h3", {}, "Llegadas de hoy (" + datos.llegadas.length + ")"),
      datos.llegadas.length === 0 ? h("p", { class: "ayuda" }, "No hay llegadas pendientes.") :
        h("ul", { class: "lista-hoy" }, datos.llegadas.map(function (l) {
          const listo = l.estado_habitacion === "disponible"
          return h("li", {},
            h("span", {}, l.cliente, h("small", {}, "Hab. " + l.habitacion + " · " + l.num_huespedes + (l.num_huespedes === 1 ? " huésped" : " huéspedes"))),
            h("span", {}, listo ? null : etiquetaEstado(l.estado_habitacion), " ",
              h("button", {
                class: "btn pequeno", type: "button", disabled: !listo,
                title: listo ? "Hacer el check-in" : "La habitación no está lista (" + l.estado_habitacion + ")",
                onclick: function () { cambiarEstadoReserva(l.id, "check-in") }
              }, "Check-in")))
        }))))
    lateral.append(h("div", { class: "tarjeta" }, h("h3", {}, "Salidas de hoy (" + datos.salidas.length + ")"),
      datos.salidas.length === 0 ? h("p", { class: "ayuda" }, "No hay salidas pendientes.") :
        h("ul", { class: "lista-hoy" }, datos.salidas.map(function (s) {
          return h("li", {},
            h("span", {}, s.cliente, h("small", {}, "Hab. " + s.habitacion + " · " + euros(s.importe_total))),
            h("button", { class: "btn pequeno secundario", type: "button", onclick: function () { cambiarEstadoReserva(s.id, "check-out") } }, "Check-out"))
        }))))
  } else {
    lateral.append(h("div", { class: "tarjeta" }, h("h3", {}, "Tus partes de trabajo"),
      h("p", { class: "ayuda" }, "Los puntos rosas del plano marcan habitaciones con partes abiertos. Pulsa una habitación para ver los detalles.")))
  }
  if (veReservas) { plano.prepend(h("p", { class: "ayuda" }, "Para cambiar a un huésped de habitación, arrastra su habitación ocupada sobre una disponible.")) }
  escenario.append(h("div", { class: "tablero" }, plano, lateral))

  // Calendario de los próximos días
  if (veReservas && datos.calendario) {
    escenario.append(h("div", { class: "cabecera-vista", style: "margin-top: 24px" },
      h("div", {}, h("h2", {}, "Calendario"), h("p", {}, "Próximos " + datos.calendario.dias + " días. Pulsa una celda vacía para reservar o una reserva para verla. Arrastra una reserva a otra fila para cambiar de habitación, o hacia los lados para cambiar de fecha."))))
    escenario.append(pintarCalendario(datos.calendario, datos.habitaciones))
  }
  document.querySelector("#estadoRegistros").textContent = datos.habitaciones.length + " habitaciones"
}

// En el plano solo se mueve a un huésped que ya está dentro, y solo a una habitación disponible
function arrastreEnPlano(casilla, hab) {
  if (hab.reserva_id) {
    casilla.draggable = true
    casilla.classList.add("movible")
    casilla.ondragstart = function (evento) {
      arrastrando = { origen: "plano", id: hab.reserva_id, habitacion_id: hab.id }
      if (evento.dataTransfer) { evento.dataTransfer.setData("text/plain", String(hab.reserva_id)) }   // lo exige Firefox
    }
    casilla.ondragend = function () { arrastrando = null }
  }
  if (hab.estado !== "disponible") { return }
  casilla.ondragover = function (evento) {
    if (arrastrando && arrastrando.origen === "plano") {
      evento.preventDefault()     // permite soltar aquí
      casilla.classList.add("destino")
    }
  }
  casilla.ondragleave = function () { casilla.classList.remove("destino") }
  casilla.ondrop = function (evento) {
    evento.preventDefault()
    casilla.classList.remove("destino")
    if (arrastrando && arrastrando.origen === "plano") {
      const idReserva = arrastrando.id
      arrastrando = null
      pedirCambio(idReserva, hab.id)
    }
  }
}

// Columna del calendario (0 = hoy) que está debajo del ratón, o null si no está sobre ningún día
function diaBajoRaton(evento) {
  const cabeceras = evento.currentTarget.closest("table").querySelectorAll("thead th")
  for (let i = 1; i < cabeceras.length; i++) {
    const caja = cabeceras[i].getBoundingClientRect()
    if (evento.clientX >= caja.left && evento.clientX < caja.right) { return i - 1 }
  }
  return null
}

// Al soltar en el calendario: la fila indica la habitación y lo desplazado hacia los lados, los días
function soltarEnCalendario(movida, habitacionId, dia) {
  let saltos = (dia === null || movida.dia === null) ? 0 : dia - movida.dia
  const mismaHabitacion = movida.habitacion_id === habitacionId
  if (movida.estado === "check-in" && saltos !== 0) {
    saltos = 0
    if (mismaHabitacion) {
      toast("aviso", "El huésped ya está dentro", "La fecha de entrada no se puede mover. Para cambiar la salida, usa Modificar.")
    }
  }
  if (mismaHabitacion && saltos === 0) { return }
  // La estancia se desplaza entera: mantiene el número de noches
  const cambios = saltos === 0 ? {} : { fecha_entrada: sumarDias(movida.entrada, saltos), fecha_salida: sumarDias(movida.salida, saltos) }
  pedirCambio(movida.id, habitacionId, cambios)
}

function pintarCalendario(calendario, habitaciones) {
  const dias = []
  for (let i = 0; i < calendario.dias; i++) { dias.push(sumarDias(calendario.desde, i)) }
  const letras = ["D", "L", "M", "X", "J", "V", "S"]

  const cabecera = h("tr", {}, h("th", { class: "cab-hab" }, "Hab."), dias.map(function (d) {
    const finde = diaSemana(d) === 0 || diaSemana(d) === 6
    return h("th", { class: (d === calendario.desde ? "hoy " : "") + (finde ? "finde" : ""), title: fechaCorta(d) },
      letras[diaSemana(d)], h("br"), d.slice(8, 10))
  }))

  // Reservas agrupadas por habitación
  const porHabitacion = {}
  calendario.reservas.forEach(function (r) {
    if (!porHabitacion[r.habitacion_id]) { porHabitacion[r.habitacion_id] = [] }
    porHabitacion[r.habitacion_id].push(r)
  })

  const filas = habitaciones.map(function (hab) {
    const celdas = []
    const reservas = porHabitacion[hab.id] || []
    let i = 0
    while (i < dias.length) {
      const dia = dias[i]
      const reserva = reservas.find(function (r) { return r.fecha_entrada <= dia && dia < r.fecha_salida })
      if (reserva) {
        // La reserva ocupa tantas celdas como noches le quedan dentro del calendario
        const noches = Math.min(dias.length - i, diasEntre(dia, reserva.fecha_salida))
        const movible = reserva.estado === "confirmada" || reserva.estado === "check-in"
        celdas.push(h("td", {
          class: "reserva r-" + reserva.estado + (movible ? " movible" : ""), colspan: noches,
          draggable: movible ? "true" : null,
          ondragstart: function (evento) {
            arrastrando = { origen: "calendario", id: reserva.id, habitacion_id: hab.id, estado: reserva.estado,
              entrada: reserva.fecha_entrada, salida: reserva.fecha_salida, dia: diaBajoRaton(evento) }
            if (evento.dataTransfer) { evento.dataTransfer.setData("text/plain", String(reserva.id)) }   // lo exige Firefox
          },
          ondragend: function () { arrastrando = null },
          title: reserva.cliente + " · " + fechaCorta(reserva.fecha_entrada) + " a " + fechaCorta(reserva.fecha_salida) + " · " + reserva.estado,
          onclick: function () { abrirReserva(reserva.id) }
        }, reserva.cliente))
        i += noches
      } else {
        const finde = diaSemana(dia) === 0 || diaSemana(dia) === 6
        celdas.push(h("td", {
          class: "vacia" + (finde ? " finde" : ""), title: "Reservar la " + hab.numero + " desde el " + fechaCorta(dia),
          onclick: function () { abrirNuevaReserva({ habitacion_id: hab.id, fecha_entrada: dia }) }
        }))
        i++
      }
    }
    // Cada fila admite soltar: la de otra habitación cambia de habitación; la propia, solo de fecha
    const fila = h("tr", { "data-habitacion": hab.id }, h("th", { class: "cab-hab", title: hab.tipo }, hab.numero), celdas)
    fila.ondragover = function (evento) {
      if (arrastrando && arrastrando.origen === "calendario") {
        evento.preventDefault()     // permite soltar aquí
        fila.classList.add("destino")
      }
    }
    fila.ondragleave = function () { fila.classList.remove("destino") }
    fila.ondrop = function (evento) {
      evento.preventDefault()
      fila.classList.remove("destino")
      if (arrastrando && arrastrando.origen === "calendario") {
        const movida = arrastrando
        arrastrando = null
        soltarEnCalendario(movida, hab.id, diaBajoRaton(evento))
      }
    }
    return fila
  })

  return h("div", { class: "calendario" }, h("table", {}, h("thead", {}, cabecera), h("tbody", {}, filas)))
}

// Panel con los datos de una habitación y lo que se puede hacer desde ahí
function abrirHabitacion(hab, datos) {
  const veReservas = RECEPCION.includes(usuario.rol)
  const detalles = [["Planta", hab.planta], ["Tipo", hab.tipo], ["Capacidad", hab.capacidad + " personas"]]
  if (hab.huesped) { detalles.push(["Huésped", hab.huesped], ["Salida", fechaCorta(hab.salida)]) }
  detalles.push(["Averías abiertas", hab.averias], ["Limpiezas pendientes", hab.limpiezas])

  const pie = []
  if (veReservas) {
    pie.push(h("button", { class: "btn secundario", type: "button", onclick: function () { abrirNuevaReserva({ habitacion_id: hab.id }) } }, "Nueva reserva"))
  }
  pie.push(h("button", { class: "btn", type: "button", onclick: function () { abrirNuevaAveria(hab.id) } }, "Avisar de avería"))

  const zonaReservas = h("div", {})
  abrirPanel({
    etiqueta: "HABITACIÓN", titulo: hab.numero,
    cuerpo: [h("p", {}, etiquetaEstado(hab.estado)),
      h("dl", { class: "detalle" }, detalles.map(function (d) { return [h("dt", {}, d[0]), h("dd", {}, d[1])] })), zonaReservas],
    pie: pie
  })
  if (veReservas) { pintarReservasHabitacion(zonaReservas, hab.id) }
}

// Reservas actuales y próximas de la habitación, con acceso al detalle y a modificarlas (solo recepción)
async function pintarReservasHabitacion(zona, habitacionId) {
  try {
    const d = await api("005-reservas.php?accion=habitacion&habitacion_id=" + habitacionId)
    vaciar(zona)
    zona.append(h("h3", {}, "Reservas de esta habitación"))
    if (d.reservas.length === 0) {
      zona.append(h("p", { class: "ayuda" }, "No tiene reservas actuales ni próximas."))
      return
    }
    zona.append(h("ul", { class: "lista-hoy" }, d.reservas.map(function (r) {
      return h("li", {},
        h("span", {}, r.cliente, h("small", {}, fechaCorta(r.fecha_entrada) + " a " + fechaCorta(r.fecha_salida) + " · " + euros(r.importe_total)), etiquetaEstado(r.estado)),
        h("span", { class: "fila-botones" },
          h("button", { class: "btn pequeno secundario", type: "button", onclick: function () { abrirReserva(r.id) } }, "Detalle"),
          h("button", { class: "btn pequeno", type: "button", onclick: function () { abrirModificar(r.id) } }, "Modificar")))
    })))
  } catch (error) { mostrarError(error) }
}
