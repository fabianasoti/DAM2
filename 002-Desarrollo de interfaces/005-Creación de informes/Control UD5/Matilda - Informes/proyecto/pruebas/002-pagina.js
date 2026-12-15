import { ejecutar } from "./001-pruebas.js";
import { ejecutarInformes } from "./003-informes.js";

const resultados = [...ejecutar(), ...ejecutarInformes()];
const bien = resultados.filter((r) => r.bien).length;
document.querySelector("#total").textContent = `${bien} de ${resultados.length} pruebas correctas`;
document.querySelector("#resultados").replaceChildren(...resultados.map((r) => {
  const fila = document.createElement("li");
  fila.textContent = `${r.bien ? "✓" : "✗"} ${r.grupo}: ${r.nombre}${r.bien ? "" : ` (${r.error})`}`;
  if (!r.bien) fila.style.color = "var(--danger-text)";
  return fila;
}));
