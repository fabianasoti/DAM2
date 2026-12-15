# Resultados de aprendizaje · UD5: creación de informes

**Proyecto:** Matilda · Informes (`Matilda - Informes/proyecto`)

**1. Estructura del informe.** Cada informe tiene cabecera con el título y los filtros aplicados, fila de encabezados de columna, detalle con las líneas y pie con la fecha y «Página X de Y» (en el PDF y en la vista previa, dividida en páginas A4).

**2. Fuentes de datos.** Los informes salen del estado de la aplicación (tareas, bloques de concentración, tiempo), guardado en `localStorage`. No he usado asistente ni diseñador: los informes se describen en código.

**3. Filtros.** Rango de fechas, área y estado de la tarea.

**4. Valores calculados.** Líneas numeradas, recuento, total general y subtotal por grupo (área, estado o semana).

**5. Gráficos.** Barras, sectores y líneas con Chart.js, a partir de los mismos datos que la tabla.

**6. Herramientas de generación.** pdfmake (PDF), Chart.js (gráficos) y SheetJS (Excel), unidas por un componente propio, «Pliego», empaquetado para reutilizarlo.

**7. Aplicación que incluye los informes.** Pantalla «Informes»: se elige informe, filtros e idioma, se genera, se ve, se imprime y se exporta a PDF, Excel, CSV y HTML.

**Por encima del mínimo:** cuatro informes y uno con subinformes, exportación a cuatro formatos, español e inglés, aviso cuando el filtro no devuelve datos e interfaz con la accesibilidad de la UD4.
