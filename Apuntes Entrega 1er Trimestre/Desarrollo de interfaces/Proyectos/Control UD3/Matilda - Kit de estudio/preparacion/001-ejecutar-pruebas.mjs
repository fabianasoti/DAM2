// Uso: node 001-ejecutar-pruebas.mjs <carpeta de jsdom>
import { createRequire } from "node:module";
const require = createRequire(`${process.argv[2]}/x.js`);
const { JSDOM } = require("jsdom");
const dom = new JSDOM("<!doctype html><body></body>", { url: "http://localhost/" });
for (const n of ["window", "document", "HTMLElement", "customElements", "CustomEvent", "Event"]) globalThis[n] = dom.window[n];
const { ejecutar } = await import("../proyecto/pruebas/001-pruebas.js");
const r = ejecutar();
for (const x of r.filter((x) => !x.bien)) console.log("FALLA", x.grupo, x.nombre, x.error);
console.log(`${r.filter((x) => x.bien).length}/${r.length} correctas`);
process.exit(r.every((x) => x.bien) ? 0 : 1);
