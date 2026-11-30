# Ready · Lector EPUB

Lector de libros EPUB en el navegador, sin librerías. Los libros se quedan en el equipo.

## Ejecutar
```bash
php -S localhost:8000
```
Abrir `http://localhost:8000` y pulsar «Probar con el libro de ejemplo». Necesita servidor (usa módulos de JavaScript).

## Qué hace
- Abre EPUB 2 y 3 (con el botón, el menú o arrastrando; si son varios a la vez, se añaden a la biblioteca sin abrirlos). Biblioteca con portada y progreso.
- Lectura por páginas (1 o 2 columnas) o con desplazamiento, también automático. Cuatro animaciones.
- **Bibliotecas propias** con nombre y color: cada libro puede estar en varias. Clasificación por lectura (por leer, leyendo, terminado; automática o elegida), búsqueda por título o autor, orden y vista de portadas o lista.
- Páginas marcadas (el botón marca y desmarca) y subrayados en cuatro colores.
- **Configuración** (en Archivo y en la barra, también sin libro abierto): color de la aplicación, modo oscuro, color de la página, letra y forma de leer, con vista previa.
- Temas claros y oscuros con muestra, mezcla de colores suaves con aviso de contraste, 6 tipos de letra, tamaño, interlineado, espaciado de letras, palabras y párrafos, ancho, alineación, guiones y regla de lectura.
- Progreso a elegir: porcentaje, página y tiempo restante (en minutos u horas y minutos).
- Barra de progreso para recorrer el libro, índice, marcadores y búsqueda.

## Atajos
`Ctrl+O` abrir · `←` `→` páginas · `Mayús+←` `Mayús+→` capítulos · `I` índice · `A` aspecto · `M` marcar · `Ctrl+F` buscar · `+` `-` letra · `S` subrayar · `O` modo oscuro · `R` regla · `P` auto · `F` pantalla completa · `B` biblioteca · `?` ayuda · `Esc` cerrar.

## Estructura
| Archivo | Responsabilidad |
|---|---|
| `js/001-zip.js` | leer el ZIP |
| `js/002-epub.js` | datos, índice y limpieza del contenido |
| `js/003-preferencias.js` | ajustes, temas y contraste |
| `js/004-biblioteca.js` | IndexedDB |
| `js/005-lector.js` | paginación, progreso, búsqueda |
| `js/006-menus.js` | menús accesibles |
| `js/007-principal.js` | acciones y eventos |
| `js/008-estante.js` | bibliotecas propias y clasificación |

## Estándares y por qué
| Estándar | Decisión en la aplicación | Motivo |
|---|---|---|
| WCAG 2.2 · 1.4.3 contraste | Temas por encima de 7:1; aviso al elegir colores | que el texto se pueda leer |
| WCAG 1.4.12 espaciado del texto | interlineado, letras, palabras y párrafos ajustables | necesidades de lectura distintas |
| WCAG 2.1.1 teclado y 2.4.7 foco visible | todo con teclado; contorno de foco | usar sin ratón |
| WCAG 2.4.1 saltar bloques | enlace «Saltar al contenido» | no recorrer los menús cada vez |
| WCAG 2.3.3 animaciones | respeta «reducir movimiento» | evitar mareos |
| WCAG 4.1.3 mensajes de estado | avisos y recuentos anunciados | usuarios de lector de pantalla |
| WAI-ARIA, patrón de menú | flechas, Intro y Escape | comportamiento ya conocido |
| Nielsen: reconocer antes que recordar | muestras de color y de letra; opciones del libro solo con un libro abierto | elegir viendo |
| Nielsen: visibilidad del estado | página, porcentaje, minutos restantes y botón de marcador iluminado | saber dónde se está |
| Nielsen: control y libertad | Escape cierra; confirmación antes de quitar un libro | deshacer errores |
| Nielsen: consistencia | nombres y atajos únicos en menú y barra | no aprender dos veces |
| Nielsen: errores comprensibles | el mensaje dice qué pasa y qué hacer | poder resolverlo |
| ISO 9241-110: individualización | perfiles rápidos y ajustes guardados | cada persona lee distinto |

## Dónde está cada acción
- **Menú:** todas las acciones, agrupadas en Archivo, Ver, Ir, Marcadores y Ayuda.
- **Barra:** las que se usan mientras se lee.
- **Lados y barra inferior:** avanzar y situarse.
- **Menú contextual:** lo que afecta a la página que se está leyendo.

## Controles elegidos
Deslizador para valores continuos (tamaño, espacios); opciones excluyentes para el modo (dos, siempre visibles); desplegable para listas largas (tema, letra); casillas para activar o desactivar; muestras de colores ya comprobados en lugar de un selector libre.

## Limitaciones
No abre libros con DRM ni en formato ZIP64, ignora el diseño propio del libro, no tiene lectura en voz alta y las tipografías de Google necesitan internet.
