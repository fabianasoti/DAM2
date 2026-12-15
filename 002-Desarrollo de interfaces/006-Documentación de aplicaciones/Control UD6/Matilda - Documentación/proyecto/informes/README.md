# pliego-informes 1.0.0

Generador de informes para aplicaciones web, sin servidor. A partir de una lista de datos y de una definición, produce:
un informe en pantalla, un **PDF** con cabecera y pie (fecha y «Página X de Y»), **Excel**, **CSV** y **HTML**, en **español e inglés**.

## Qué resuelve
| Parte del informe | Cómo |
|---|---|
| Cabecera y encabezado de columnas | título del informe, filtros aplicados y fila de títulos |
| Detalle numerado | columna «N.º» continua, también a través de los grupos |
| Filtros | por rango de fechas o por elección de un valor |
| Grupos | subtotal por grupo y total general |
| Gráfico | barras, sectores o líneas con Chart.js, de los mismos datos. Si solo hay una categoría (un anillo entero, una línea con un punto), usa la `alternativa` de la definición o pasa a barras |
| Pie | fecha de generación y «Página X de Y», en el PDF y en la vista previa (que se divide en páginas A4) |
| Sin datos | aviso claro en lugar de un informe vacío |
| Subinformes | `construirCombinado`: varios informes con los mismos filtros en un documento |

## Cargar
Necesita estas librerías como globales (en `lib/` del proyecto): `pdfmake` y su `vfs_fonts`, `Chart` (Chart.js) y, para Excel, `XLSX` (SheetJS).

```html
<script src="lib/pdfmake.min.js"></script><script src="lib/vfs_fonts.js"></script>
<script src="lib/chart.umd.min.js"></script><script src="lib/xlsx.full.min.js"></script>
<script type="module"> import * as pliego from "./informes/index.js"; </script>
```

## Definir un informe
```js
const ventas = {
  id: "ventas",
  titulo: { es: "Ventas", en: "Sales" },
  fuente: (datos) => datos.pedidos,                       // devuelve una lista de objetos
  filtros: [
    { id: "fechas", tipo: "rango", campo: "dia", titulo: { es: "Fecha", en: "Date" } },
    { id: "zona", tipo: "seleccion", campo: "zona", titulo: { es: "Zona", en: "Region" } }
  ],
  columnas: [
    { campo: "dia", titulo: { es: "Fecha", en: "Date" }, tipo: "fecha" },
    { campo: "importe", titulo: { es: "Importe", en: "Amount" }, tipo: "numero", total: "suma" }
  ],
  agrupar: { campo: "zona", titulo: { es: "Zona", en: "Region" } },
  grafico: { tipo: "barras", por: "grupo", valor: "importe", titulo: { es: "Importe por zona", en: "Amount by region" },
    alternativa: { por: "dia", titulo: { es: "Importe por día", en: "Amount per day" } } }   // si solo hay una zona
};
```
**Tipos de columna:** `texto`, `fecha` (AAAA-MM-DD), `numero`, `minutos`, `porcentaje`. `total: "suma"` suma la columna.
Con `valores: { clave: { es, en } }` se traducen los valores (por ejemplo, un estado).

## Usar
```js
const modelo = construirInforme(ventas, datos, { fechas: { desde: "2026-01-01", hasta: "" }, zona: "Norte" }, "es");
if (esVacio(modelo)) { /* mostrar el aviso */ }
contenedor.append(dibujarInforme(modelo));                 // vista previa
descargar(await generarPdf(modelo), "ventas.pdf");          // PDF
descargar(exportarCsv(modelo), "ventas.csv", "text/csv");   // CSV
descargar(new Blob([exportarExcel(modelo, XLSX)]), "ventas.xlsx");
```

## Funciones
| Función | Hace |
|---|---|
| `construirInforme(definicion, datos, filtros, idioma, ahora)` | aplica filtros, agrupa, numera y calcula; devuelve el modelo |
| `construirCombinado(definicion, datos, filtros, idioma)` | un informe de varios informes |
| `dibujarFiltros(definicion, datos, idioma, valores, alCambiar)` | crea los controles de filtro; devuelve `{ nodo, leer }` |
| `dibujarInforme(modelo)` | la vista previa en HTML |
| `generarPdf(modelo)` | PDF como `Blob` (promesa) |
| `definicionPdf(modelo, imagenes)` | la descripción del PDF, sin generarlo (útil para probar) |
| `exportarCsv`, `exportarHtml`, `exportarExcel` | las demás salidas |
| `esVacio(modelo)` | `true` si ningún dato cumple los filtros |
| `t(clave, idioma, variables)` | textos de la interfaz del informe |

## Idiomas
`es` y `en`. Para añadir otro hay que añadirlo a `001-idiomas.js`; una prueba comprueba que no falte ningún texto.

## Licencias
Usa pdfmake (MIT), Chart.js (MIT) y SheetJS Community Edition 0.18.5 (Apache 2.0); sus licencias están en `lib/`.
