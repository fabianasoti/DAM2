# Apuntes: Ready (RA 4, diseño de interfaces)

## 1. La idea en dos frases
Un lector de libros EPUB que se adapta a quien lee. Lo que se evalúa es el **diseño de la interfaz**: estándares, menús, controles, legibilidad y mensajes.

## 2. Los estándares, en claro
| Estándar | Qué es | Dónde se ve |
|---|---|---|
| **WCAG 2.2** | pautas de accesibilidad web; niveles A, AA y AAA | contraste, teclado, foco, espaciado |
| **WAI-ARIA** | atributos que explican la interfaz a los lectores de pantalla | `role="menubar"`, `aria-pressed`, `aria-live` |
| **Heurísticas de Nielsen** | 10 principios de usabilidad | estado visible, consistencia, errores claros |
| **ISO 9241-110** | principios de diálogo persona-sistema | que cada cual lo adapte |

**Usabilidad:** que se pueda usar con eficacia y sin esfuerzo. **Accesibilidad:** que puedan usarlo también personas con alguna limitación.

**Contraste:** de 1:1 (igual color) a 21:1 (negro y blanco). Para texto normal, AA pide 4,5:1 y AAA 7:1. Los temas de página y las mezclas de muestras superan 7:1.

## 3. Dónde va cada acción
| Sitio | Qué lleva | Por qué |
|---|---|---|
| Menús | todas | es donde se busca |
| Barra de herramientas | las frecuentes al leer | un clic |
| Lados y barra inferior | pasar página y situarse | junto al contenido |
| Menú contextual y burbuja | lo de la selección o la página | junto a lo afectado |
| Teclado | atajos | rapidez y acceso sin ratón |

Todas salen de **un solo objeto `acciones`** (`007-principal.js`): mismo nombre, atajo y comportamiento en todas partes. Eso es consistencia. Sin libro abierto se ocultan las que no sirven.

## 4. Qué control para cada cosa
| Dato | Control | Motivo |
|---|---|---|
| Tamaño, espaciados | deslizador | valor continuo, se ve al instante |
| Modo oscuro | interruptor | dos estados |
| Páginas o desplazamiento | botones de opción | excluyentes y visibles |
| Colores y letras | muestras | se reconoce mejor que se recuerda |
| Qué progreso ver | casillas | se pueden marcar varias |
| Apartados de configuración | pestañas | poco contenido cada vez |
| Quitar un libro | diálogo de confirmación | acción que no se deshace |

## 5. Cómo funciona por dentro
1. **Un EPUB es un ZIP.** `001-zip.js` lee su índice y descomprime con `DecompressionStream`.
2. Dentro, `container.xml` señala el archivo `.opf`, que lista capítulos (*spine*), datos y portada. El índice está en `nav` o `ncx` (`002-epub.js`).
3. **Limpieza:** solo pasan etiquetas de una lista permitida y se crean elementos nuevos. Fuera `script`, `iframe`, `onclick` o `javascript:`.
4. **Paginar:** columnas de CSS del ancho de la pantalla; pasar página es desplazar la hoja (`005-lector.js`).
5. **Progreso:** cada capítulo pesa según sus letras. El tiempo restante supone 200 palabras por minuto.
6. **Subrayado:** se guarda la posición de inicio y fin en el texto del capítulo, así sigue en su sitio al cambiar la letra.
7. **Guardado:** libros, marcas y posición en `IndexedDB`; ajustes en `localStorage`.

## 6. Archivos
`001-zip` ZIP · `002-epub` libro y limpieza · `003-preferencias` temas, límites y contraste · `004-biblioteca` IndexedDB · `005-lector` páginas, progreso, animaciones, subrayado · `006-menus` menús con teclado · `007-principal` acciones y eventos.

## 7. Accesibilidad que puedes enseñar
`Tab` y flechas en los menús, `Escape` para cerrar, foco siempre visible, "Saltar al contenido", avisos anunciados, y sin animaciones si el sistema pide reducir movimiento.

## 8. Mensajes
Dicen **qué pasa y qué hacer**: "El archivo está incompleto… Prueba a descargarlo de nuevo". Los errores se quedan hasta que se cierran; los avisos normales se van solos.

## 9. Preguntas que te pueden hacer
- **¿Cómo has probado la usabilidad?** La probé yo y corregí lo confuso (animación y configuración). Con otras personas, solo si haces `003-prueba-de-usabilidad.md`.
- **¿Cumple WCAG?** Se han aplicado criterios concretos; no se ha hecho una auditoría completa, así que no digas "cumple WCAG".
- **¿Por qué quitar el diseño del libro?** Para que los ajustes funcionen siempre y por seguridad.
- **¿Se envían los libros a algún sitio?** No, se quedan en el navegador.
- **¿Qué es el CSP del `index.html`?** Una norma que impide ejecutar código que no sea de la aplicación.

## 10. Límites y mejoras
Sin lectura en voz alta, sin DRM ni ZIP64. Futuro: bibliotecas personalizadas y clasificación de libros.
