# Matilda · Informes

Matilda es un espacio para organizar proyectos, trabajos y estudios (tareas, agenda, apuntes y tiempo de concentración).
Esta versión añade la pantalla **Informes**: genera informes con los datos de la propia aplicación, los muestra, los imprime y los exporta.

## Ejecutar
```bash
php -S localhost:8000
```
Abrir `http://localhost:8000`, entrar con cualquier nombre y, en **Ajustes → Cargar datos de ejemplo**, tener datos con los que probar. Después, **Informes**.
Los datos de Matilda se guardan en el navegador (`localStorage`); no hay servidor ni base de datos.

## Qué informes hay
| Informe | Qué cuenta | Filtros | Gráfico |
|---|---|---|---|
| Actividad de concentración | bloques de concentración por área, con subtotal por área | fechas, área | barras |
| Estado de las tareas | tareas por estado y si van en plazo | fecha límite, área, estado | sectores |
| Actividad día a día | tiempo en la app, concentración y tareas hechas, con subtotal por semana | fechas | líneas |
| Informe completo | los tres anteriores como subinformes de un solo documento | fechas y área | uno por subinforme |

Cada informe se ve en pantalla y se puede **imprimir** y exportar a **PDF**, **Excel**, **CSV** y **HTML**, en **español o inglés**.

## Dónde está cada criterio de la UD5
| # | Criterio | Dónde |
|---|---|---|
| 1 | Estructura: título, encabezado de columnas, detalle, pie con fecha y página | `informes/006-pdf.js` (cabecera y pie del PDF), `informes/007-vista.js` (vista previa) |
| 2 | Fuente de datos | `js/010-definiciones-informes.js`: cada informe define su `fuente` a partir del estado guardado de Matilda. No se ha usado asistente ni diseñador: el informe se describe en código |
| 3 | Filtros | rango de fechas, área y estado; controles creados por `dibujarFiltros` |
| 4 | Líneas numeradas, recuentos, totales y subtotales | `informes/003-modelo.js` (`construirInforme`) |
| 5 | Gráficos | `informes/005-graficos.js` (Chart.js), con los mismos datos que la tabla |
| 6 | Herramienta de informes | **pdfmake** para el PDF, **Chart.js** para los gráficos, **SheetJS** para Excel, y el componente propio `informes/` («Pliego») que los une |
| 7 | Integrado en la aplicación | pantalla «Informes» (`js/011-informes.js`): ver, imprimir y exportar a PDF y a más formatos |

## Para subir nota
- Cuatro informes y un **informe con subinformes**.
- Subtotales por grupo y total general (también en Excel, CSV y HTML).
- Exportación a PDF, Excel, CSV y HTML.
- Español e inglés (títulos, columnas, métodos, fechas y números).
- Aviso claro cuando el filtro no devuelve datos, y botones de salida desactivados.
- Gráficos que **se adaptan a los datos**: con una sola categoría (por ejemplo, un solo estado de tarea) cambian a otro desglose en lugar de mostrar un anillo entero.
- Gráfico con texto alternativo y tablas con encabezados accesibles.

## Por qué estas herramientas
- **pdfmake:** el PDF se describe como datos (tablas, cabecera, pie con `Página X de Y`), no se dibuja a mano. Funciona en el navegador sin servidor.
- **Chart.js:** gráficos estándar que se pueden dibujar en pantalla y convertir en imagen para el PDF.
- **SheetJS:** crea libros de Excel reales (`.xlsx`).
- **Pliego (propio):** separa el *modelo* del informe (filtros, grupos, totales) de cómo se muestra. Por eso los cuatro formatos dan los mismos números y se puede probar sin navegador.
- Las librerías están en `lib/` con sus licencias: la aplicación funciona sin internet.

## Aportación sobre mi trabajo anterior
El generador parte de la idea del módulo de informes de Thistle (parte diario, resumen mensual y factura, que solo se imprimían con el diálogo del navegador). Aquí es un componente genérico (`informes/`, empaquetado en `paquete/`) que sirve para cualquier lista de datos, añade grupos, gráficos, filtros, idiomas y exportación, y se puede reutilizar en otras aplicaciones.

## Aspecto
Botánica editorial: crema, bosque, salvia, lavanda y rosa empolvado; Instrument Serif para los títulos y DM Sans para el texto; menú lateral y bordes discretos; sin dibujos de fondo, para que cada persona decore su mesa a su gusto. Todo sale de `css/001-tokens.css`, así que se cambia en un solo sitio.

## Pruebas
- `pruebas.html`: pruebas unitarias en el navegador (componentes de Matilda y generador de informes).
- Desde la terminal: `node preparacion/001-ejecutar-pruebas.mjs <carpeta con jsdom y xlsx>`.
- `preparacion/002-e2e.html`: abre la aplicación con datos de ejemplo, genera cada informe desde la interfaz y comprueba el PDF, el Excel, el CSV y el HTML reales.

## Limitaciones
- La vista previa se divide en páginas A4 numeradas, pero mide el contenido en pantalla: el PDF puede cortar en otro sitio.
- Los datos de Matilda viven en un solo navegador.
- El Excel no lleva formato de celdas (solo anchos de columna).
- SheetJS 0.18.5 se usa solo para escribir archivos, nunca para leer los de otras personas.
