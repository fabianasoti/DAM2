/** Ayudas de pantalla: crear elementos, avisos y diálogos. */
export const $ = (selector) => document.querySelector(selector);

export function crear(etiqueta, atributos = {}, ...hijos) {
  const elemento = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (typeof valor === "function") elemento.addEventListener(clave.slice(2), valor); // "onclick" -> "click"
    else elemento.setAttribute(clave, valor);
  }
  elemento.append(...hijos); // el texto se añade como texto, nunca como HTML
  return elemento;
}

export function avisar(mensaje) {
  const aviso = crear("div", { class: "aviso" }, mensaje);
  $("#avisos").append(aviso);
  setTimeout(() => aviso.remove(), 4500);
}

/** Pregunta antes de borrar. Devuelve una promesa con true o false. */
export function confirmar(mensaje, accion = "Eliminar") {
  return new Promise((resolver) => {
    const dialogo = crear("dialog", {});
    const cerrar = (respuesta) => { dialogo.remove(); resolver(respuesta); };
    dialogo.append(
      crear("p", {}, mensaje),
      crear("div", { class: "fila" },
        crear("button", { type: "button", onclick: () => cerrar(false) }, "Cancelar"),
        crear("button", { type: "button", class: "principal", "data-si": "", onclick: () => cerrar(true) }, accion))
    );
    dialogo.addEventListener("cancel", () => cerrar(false));
    document.body.append(dialogo);
    if (dialogo.showModal) dialogo.showModal();
    else dialogo.setAttribute("open", "");
  });
}
