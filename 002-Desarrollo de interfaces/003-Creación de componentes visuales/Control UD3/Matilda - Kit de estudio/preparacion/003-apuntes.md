# Apuntes: Matilda (RA 3, componentes visuales)

## 1. La idea en dos frases
Matilda sirve para organizar tareas, tiempo y apuntes. Lo que se evalúa son sus **cinco componentes reutilizables**; la aplicación demuestra que funcionan.

## 2. Qué es un componente
Una pieza de interfaz con su propia pantalla y comportamiento, que se usa como una etiqueta HTML: `<mt-anillo valor="3" maximo="5">`.

| Concepto | Qué es | Ejemplo |
|---|---|---|
| Custom Element | etiqueta propia registrada con `customElements.define` | `mt-anillo` |
| Shadow DOM | HTML y estilos interiores aislados de la página | el CSS de fuera no lo rompe |
| Atributo | valor escrito en la etiqueta, siempre texto | `maximo="5"` |
| Propiedad | valor al que se accede desde JavaScript (`get`/`set`) | `anillo.valor = 4` |
| Método | orden que se le da | `temporizador.iniciar()` |
| Evento | aviso del componente hacia fuera | `mt-completada` |

**Ciclo de vida:** `constructor` (crea el Shadow DOM) → `connectedCallback` (se pone en la página y se pinta) → `attributeChangedCallback` (cambia un atributo observado) → `disconnectedCallback` (se quita; el temporizador para su intervalo).

## 3. La clase base (`001-base.js`)
Los cinco heredan de `ComponenteBase`, que evita repetir código:
- `texto()` y `numero()`: leen un atributo y dan el **valor por defecto** si falta o no es válido.
- `emitir()`: lanza un `CustomEvent` con `bubbles` y `composed`, para que salga del Shadow DOM.
- `crear()` pone el texto con `textContent`: lo que escribe el usuario nunca se ejecuta como HTML.
- `montar()`: sustituye el contenido y añade los estilos.

## 4. Los cinco componentes
| Componente | Por defecto | Métodos | Eventos |
|---|---|---|---|
| `mt-temporizador` | pomodoro 25/5 | iniciar, pausar, saltar, reiniciar, elegirMetodo | mt-inicio, mt-pausa, mt-tick, mt-fase, mt-metodo |
| `mt-anillo` | 0 de 100 | incrementar | mt-completo |
| `mt-racha` | 12 semanas | marcar | mt-dia |
| `mt-insignia` | "Logro", meta 1 | desbloquear | mt-desbloqueada, mt-seleccion |
| `mt-kanban` | tres columnas | anadir, mover, eliminar | mt-cambio, mt-completada, mt-editar, mt-antes-eliminar |

**Cosas que conviene saber explicar**
- **Temporizador:** la lógica está aparte (`Reloj`, en `002-reloj.js`), sin pantalla, y por eso se prueba sola. No resta segundos uno a uno: calcula con la hora real (`Date.now()`), así no se atrasa en segundo plano. El intervalo solo refresca.
- **Kanban:** se puede arrastrar y también usar flechas (teclado y móvil). `mt-antes-eliminar` es **cancelable**: la aplicación lo detiene con `preventDefault()`, pregunta y luego elimina. `filtro` oculta tarjetas sin borrarlas.
- **Racha:** las fechas son texto `AAAA-MM-DD` en hora local. Si hoy aún no cuenta, se mira desde ayer.
- **Anillo:** es un SVG; el avance se hace recortando el trazo (`stroke-dashoffset`). Tiene `role="progressbar"`.

## 5. Eventos y acciones (`js/005-principal.js`)
El componente **avisa** y la aplicación **decide**. Ejemplo: `mt-kanban` lanza `mt-completada` → se anota si fue en plazo → se revisan logros → se guarda → se repinta. El componente no sabe que existen los logros: por eso es reutilizable.

## 6. La aplicación
| Archivo | Hace |
|---|---|
| `001-datos.js` | estado, guardado, rachas, logros, tiempo |
| `002-comun.js` | crear elementos, avisos, confirmaciones |
| `003-agenda.js` | calendario y citas |
| `004-apuntes.js` | biblioteca de libretas |
| `005-principal.js` | une componentes y datos |
| `006-laboratorio.js` | página para probar componentes |
| `007-ajustes.js` | ajustes, áreas y copias |
| `008-muestra.js` | datos de ejemplo |

Los datos se guardan en `localStorage` como JSON. Al cargar, `normalizar()` repone lo que falte, para que un guardado roto no deje la aplicación en blanco. El tiempo en la app se suma cada 15 segundos solo si la pestaña está a la vista.

## 7. Pruebas, documentación y paquete
- **Prueba unitaria:** comprueba una pieza aislada. Hay 35 en `pruebas/001-pruebas.js`: monta el componente, hace algo y compara (`igual`).
- **Herramientas:** laboratorio propio, DevTools, página de pruebas, Node con jsdom.
- **Documentación:** `componentes/README.md`.
- **Empaquetado:** `npm pack` crea el `.tgz` a partir de `package.json`; se instala con `npm install ./matilda-componentes-1.1.0.tgz`.

## 8. Preguntas que te pueden hacer
- **¿Por qué componentes web y no React?** Son del propio navegador, sin dependencias y sirven en cualquier página. A cambio escribo más.
- **¿Diferencia entre atributo y propiedad?** El atributo está en el HTML y es texto; la propiedad es del objeto y puede ser una lista (`tareas`).
- **¿Para qué el Shadow DOM?** Para que los estilos no se mezclen. El tema entra por variables CSS (`--cta`).
- **¿Qué probaste y qué no?** Lógica, componentes y datos con pruebas. El aspecto lo revisé yo en el navegador. El arrastre no tiene prueba automática: di que lo comprobaste solo si lo has hecho.
- **¿Es seguro?** No hay servidor ni cuentas. El texto se inserta sin interpretarse. Cualquiera con acceso al navegador ve los datos.

## 9. Límites y mejoras
Sin sincronización; un bloque en marcha se pierde al recargar. Futuro: inicio como pizarra con stickers y widgets, y app móvil.
