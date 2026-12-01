# Aspecto B: Tablero de recepción

## 1. Resumen en 3 líneas
Una pantalla que enseña de un vistazo cómo está el hotel: el plano de las 50 habitaciones por planta y color de estado, las llegadas y salidas de hoy con sus botones de check-in y check-out, y un calendario de ocupación de 14 días. Arrastrando una habitación ocupada sobre una disponible se cambia al huésped, con confirmación. Al pulsar una habitación salen sus reservas actuales y próximas, y recepción puede ver el detalle o modificarlas ahí mismo. Está hecha sin librerías. Cada rol ve solo lo que necesita: limpieza y mantenimiento ven el estado de las habitaciones pero no los nombres de los huéspedes.

## 2. Mapa de archivos y recorrido
`js/006-tablero.js` (plano, lista de llegadas y salidas, calendario, panel de habitación) → `api/006-tablero.php` (una sola petición con todo) → tablas `habitaciones`, `reservas`, `clientes`, `mantenimiento`. Colores en `css/002-estilo.css` (tokens de tu manual). Las acciones (check-in, nueva reserva) reutilizan `js/005-reservas.js`.

## 3. Fragmentos clave
**B1. `api/006-tablero.php` líneas 9-26 y 28-56:** una consulta devuelve las habitaciones con dos subconsultas (averías y limpiezas abiertas); solo si el rol es admin o recepción se añaden el huésped actual, las llegadas, las salidas y las reservas del calendario. Concepto: datos mínimos por rol, en el servidor.

**B2. `js/006-tablero.js` líneas 162-235 (`pintarCalendario`):** para cada habitación recorre los 14 días; si una reserva cubre el día, dibuja **una sola celda con `colspan`** igual a las noches que le quedan dentro del calendario, y salta esos días; si no, dibuja una celda vacía en la que se puede pulsar para reservar. Concepto: construir una tabla a partir de datos.

**B3. `js/006-tablero.js` líneas 14-104:** agrupa las habitaciones por planta, crea una casilla por habitación con su color y, al pulsar un estado de la leyenda, atenúa las demás. Concepto: interfaz reactiva con JavaScript puro.

**B4. `css/002-estilo.css` líneas 152-155:** un color por estado usando las variables de tu manual (verde disponible, azul bosque ocupada, amarillo sucia, rojo mantenimiento). Concepto: sistema de diseño con tokens.

**B5. `js/002-nucleo.js` líneas 7-28 (`h`):** función que crea elementos y añade el texto como texto, no como HTML. Concepto: evitar la inyección de código en la interfaz.

**B6. `js/006-tablero.js` líneas 238-278 (`abrirHabitacion` y `pintarReservasHabitacion`) y `api/005-reservas.php` líneas 106-114:** al pulsar una habitación se piden sus reservas actuales y próximas (solo recepción y administración) con los botones Detalle y Modificar. Concepto: llegar a los datos desde donde se está trabajando.

## 4. Conceptos de la unidad aplicados
Diseño de interfaces para un ERP (cuadro de mando operativo, color como código de estado, ayuda visual); consultas con agregados y subconsultas; separación cliente-servidor; control de acceso por rol; accesibilidad básica (botones reales, `title`, foco visible).

## 5. Decisiones técnicas
- **Una sola llamada** (`006-tablero.php`) en vez de varias: menos peticiones y todo coherente en el mismo instante. Coste: la respuesta pesa unos 28 KB.
- **Tabla con `colspan`** para el calendario en vez de un diagrama dibujado: es accesible y se alinea sola. Coste: no se pueden solapar barras (no hace falta, porque no hay solapes).
- **Sin librerías:** control total y nada que instalar. Coste: hay que escribir más código.
- **Datos filtrados en el servidor, no ocultos en el navegador:** si un rol no debe ver un nombre, el nombre ni viaja.
- **Calendario de 14 días fijos desde hoy:** simple y suficiente para recepción.

## 6. Ejecución y datos
Entrar como recepción → Recepción → Tablero. Datos: 50 habitaciones (24 ocupadas, 19 disponibles, 5 sucias y 2 en mantenimiento con la base de ejemplo) y las reservas de los próximos 14 días. Un punto rosa en una casilla indica partes de trabajo abiertos.

## 7. Verificación (real, con navegador simulado)
- El tablero dibuja 50 habitaciones; la leyenda suma 50 (19 + 24 + 5 + 2); pulsar un estado destaca solo esas habitaciones.
- El calendario tiene 50 filas y 14 días, y **cada fila ocupa exactamente 14 columnas** aunque haya reservas largas con `colspan`.
- Pulsar una celda vacía abre "Nueva reserva" con la fecha puesta y la habitación elegida.
- Limpieza ve el estado de las 50 habitaciones, pero **sin nombres de huéspedes y sin calendario**; en el servidor, `006-tablero.php` no envía esos datos a ese rol.
- `006-tablero.php` responde en 3,3 ms de mediana (28 KB).
- Los nombres con etiquetas HTML se muestran como texto y no se ejecutan.
- **Reservas desde la habitación:** la lista no muestra pasadas ni canceladas; mantenimiento y limpieza no pueden verlas (403); desde ahí se abre el detalle, se modifica y se editan los datos del cliente (probado con navegador simulado).
- **Sin verificar:** el aspecto real (colores, espaciado, adaptación a pantalla) en un navegador de verdad.

## 8. Limitaciones y mejora
El arrastre no funciona con el dedo; el calendario no avanza ni retrocede; con muchas habitaciones habría que paginar. Mejora: navegar por semanas.

## 9. Glosario
- **Tablero (rack) de recepción:** vista general del estado del hotel.
- **colspan:** atributo de celda de tabla que ocupa varias columnas.
- **Token de diseño:** variable con un color o medida con significado.
- **Leyenda interactiva:** etiquetas que sirven para filtrar.
- **Planta:** piso del hotel.
- **Parte de trabajo:** aviso de limpieza o avería.
- **Atenuar:** bajar la opacidad de lo que no interesa.
- **Datos mínimos:** enviar a cada rol solo lo que necesita.
