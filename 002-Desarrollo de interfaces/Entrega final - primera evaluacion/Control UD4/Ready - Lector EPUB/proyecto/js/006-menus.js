/**
 * Barra de menús y menú contextual siguiendo el patrón ARIA:
 * flechas para moverse, Intro para elegir y Escape para salir.
 * Cada opción es el nombre de una acción; el texto y el atajo están en un solo sitio.
 */
export class Menus {
  constructor(barra, menus, acciones) {
    this.barra = barra;
    this.acciones = acciones;
    this.abierto = null;
    this.botones = [];
    barra.setAttribute("role", "menubar");
    menus.forEach(({ titulo, opciones }, indice) => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.textContent = titulo;
      boton.setAttribute("role", "menuitem");
      boton.setAttribute("aria-haspopup", "true");
      boton.setAttribute("aria-expanded", "false");
      boton.tabIndex = indice === 0 ? 0 : -1;
      const caja = document.createElement("div");
      caja.className = "menu";
      caja.append(boton, this.lista(opciones, titulo));
      barra.append(caja);
      this.botones.push(boton);
      boton.addEventListener("click", () => (this.abierto === boton ? this.cerrar() : this.abrir(boton)));
      boton.addEventListener("mouseenter", () => { if (this.abierto && this.abierto !== boton) this.abrir(boton); });
    });
    barra.addEventListener("keydown", (e) => this.teclaBarra(e));
    document.addEventListener("click", (e) => {
      if (!this.barra.contains(e.target)) this.cerrar();
      if (this.contextual && !this.contextual.contains(e.target)) this.cerrarContextual();
    });
  }

  lista(opciones, etiqueta) {
    const lista = document.createElement("div");
    lista.className = "desplegable";
    lista.setAttribute("role", "menu");
    lista.setAttribute("aria-label", etiqueta);
    lista.hidden = true;
    for (const nombre of opciones) {
      if (nombre === "-") {
        const raya = document.createElement("hr");
        raya.setAttribute("role", "separator");
        lista.append(raya);
        continue;
      }
      const accion = this.acciones[nombre];
      const opcion = document.createElement("button");
      opcion.type = "button";
      opcion.tabIndex = -1;
      opcion.dataset.accion = nombre;
      opcion.setAttribute("role", accion.marcada ? "menuitemcheckbox" : "menuitem");
      const texto = document.createElement("span");
      texto.textContent = accion.texto;
      const atajo = document.createElement("kbd");
      atajo.textContent = accion.atajo || "";
      opcion.append(texto, atajo);
      opcion.addEventListener("click", () => {
        if (opcion.getAttribute("aria-disabled") === "true") return;
        this.cerrar();
        this.cerrarContextual();
        accion.hacer();
      });
      lista.append(opcion);
    }
    lista.addEventListener("keydown", (e) => this.teclaLista(e, lista));
    return lista;
  }

  /** Marca las opciones activadas y atenúa las que ahora no se pueden usar. */
  actualizar(raiz = this.barra) {
    for (const opcion of raiz.querySelectorAll("[data-accion]")) {
      const accion = this.acciones[opcion.dataset.accion];
      opcion.hidden = Boolean(accion.visible && !accion.visible());
      opcion.setAttribute("aria-disabled", String(accion.disponible ? !accion.disponible() : false));
      if (accion.marcada) opcion.setAttribute("aria-checked", String(accion.marcada()));
    }
    // Sin separadores sueltos y sin menús vacíos.
    for (const lista of raiz.classList?.contains("desplegable") ? [raiz] : raiz.querySelectorAll(".desplegable")) {
      let ultima = null;
      let hay = false;
      for (const hijo of lista.children) {
        if (hijo.tagName === "HR") { hijo.hidden = !hay || Boolean(ultima); if (!hijo.hidden) ultima = hijo; }
        else if (!hijo.hidden) { hay = true; ultima = null; }
      }
      if (ultima) ultima.hidden = true;
      if (lista.parentElement?.classList.contains("menu")) lista.parentElement.hidden = !hay;
    }
  }

  abrir(boton, enfocar = false) {
    this.cerrar();
    this.cerrarContextual();
    this.actualizar();
    this.abierto = boton;
    boton.setAttribute("aria-expanded", "true");
    boton.nextElementSibling.hidden = false;
    for (const b of this.botones) b.tabIndex = b === boton ? 0 : -1;
    if (enfocar) boton.nextElementSibling.querySelector("button:not([hidden])")?.focus();
  }

  cerrar() {
    if (!this.abierto) return;
    this.abierto.setAttribute("aria-expanded", "false");
    this.abierto.nextElementSibling.hidden = true;
    this.abierto = null;
  }

  vecino(boton, salto) {
    const visibles = this.botones.filter((b) => !b.parentElement.hidden);
    return visibles[(visibles.indexOf(boton) + salto + visibles.length) % visibles.length];
  }

  teclaBarra(e) {
    if (!this.botones.includes(e.target)) return;
    const mover = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (mover) {
      const siguiente = this.vecino(e.target, mover);
      const seguirAbierto = Boolean(this.abierto);
      for (const b of this.botones) b.tabIndex = b === siguiente ? 0 : -1;
      siguiente.focus();
      if (seguirAbierto) this.abrir(siguiente);
    } else if (["ArrowDown", "Enter", " "].includes(e.key)) {
      this.abrir(e.target, true);
    } else if (e.key === "Escape") {
      this.cerrar();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }

  teclaLista(e, lista) {
    const opciones = [...lista.querySelectorAll("button:not([hidden])")];
    const actual = opciones.indexOf(document.activeElement);
    const destino = { ArrowDown: actual + 1, ArrowUp: actual - 1, Home: 0, End: opciones.length - 1 }[e.key];
    if (destino !== undefined) {
      opciones[(destino + opciones.length) % opciones.length].focus();
    } else if (e.key === "Escape" || e.key === "Tab") {
      const boton = this.abierto;
      this.cerrar();
      this.cerrarContextual();
      if (e.key === "Tab") return;
      boton?.focus();
    } else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && this.abierto) {
      this.abrir(this.vecino(this.abierto, e.key === "ArrowRight" ? 1 : -1), true);
    } else if (e.key === "Enter" || e.key === " ") {
      document.activeElement.click();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }

  abrirContextual(opciones, x, y) {
    this.cerrar();
    this.cerrarContextual();
    const lista = this.lista(opciones, "Acciones de lectura");
    lista.classList.add("contextual");
    lista.hidden = false;
    this.actualizar(lista);
    document.body.append(lista);
    lista.style.left = `${Math.max(0, Math.min(x, window.innerWidth - lista.offsetWidth - 8))}px`;
    lista.style.top = `${Math.max(0, Math.min(y, window.innerHeight - lista.offsetHeight - 8))}px`;
    this.contextual = lista;
    lista.querySelector("button:not([hidden])")?.focus();
  }

  cerrarContextual() {
    this.contextual?.remove();
    this.contextual = null;
  }
}
