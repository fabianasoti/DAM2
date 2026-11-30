/** Biblioteca: guarda los libros, la posición y los marcadores en IndexedDB. */
const memoria = new Map(); // se usa si el navegador no deja usar IndexedDB

function base() {
  return new Promise((ok, mal) => {
    const peticion = indexedDB.open("ready", 1);
    peticion.onupgradeneeded = () => peticion.result.createObjectStore("libros", { keyPath: "id" });
    peticion.onsuccess = () => ok(peticion.result);
    peticion.onerror = () => mal(peticion.error);
  });
}

async function operar(modo, accion) {
  const db = await base();
  return new Promise((ok, mal) => {
    const transaccion = db.transaction("libros", modo);
    const peticion = accion(transaccion.objectStore("libros"));
    transaccion.oncomplete = () => { db.close(); ok(peticion.result); };
    transaccion.onerror = transaccion.onabort = () => { db.close(); mal(transaccion.error); };
  });
}

const hayBase = () => typeof indexedDB !== "undefined";

export async function listar() {
  const libros = hayBase() ? await operar("readonly", (a) => a.getAll()) : [...memoria.values()];
  return libros.sort((a, b) => b.abierto - a.abierto);
}
export async function obtener(id) {
  return hayBase() ? operar("readonly", (a) => a.get(id)) : memoria.get(id);
}
export async function guardar(registro) {
  if (!hayBase()) return memoria.set(registro.id, registro);
  return operar("readwrite", (a) => a.put(registro));
}
export async function borrar(id) {
  if (!hayBase()) return memoria.delete(id);
  return operar("readwrite", (a) => a.delete(id));
}
export const identificador = (libro, tamano) => `${libro.titulo}|${libro.autor}|${tamano}`;
