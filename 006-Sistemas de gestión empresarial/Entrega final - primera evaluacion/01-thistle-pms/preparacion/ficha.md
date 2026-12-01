# Ficha: Thistle PMS (ERP hotelero, común a los 4 aspectos)

## Decisiones técnicas y alternativas descartadas
| Decisión | Alternativa descartada | Por qué |
|---|---|---|
| Cliente-servidor con JSON (HTML/JS + PHP) | PHP que genera el HTML | Separación estricta, como en clase; se prueba la API sola. |
| SQLite | MySQL | Sin servidor y recomendado por el profe para prototipar; MySQL queda como siguiente paso. |
| Disponibilidad validada en PHP **y** con disparador en la base | Solo PHP | El disparador protege aunque se escriba directamente en la base. |
| Transacción `BEGIN IMMEDIATE` al reservar | Sin bloqueo | Evita que dos recepcionistas reserven a la vez (probado con 12). |
| Permisos por rol en el servidor | Solo ocultar botones | Ocultar no protege. |
| Datos mínimos por rol | Mandar todo y ocultar en el navegador | Si no se envía, no se puede ver. |
| Gráficas, calendario y plano propios | Librerías | Control, ligereza y colores del manual. |
| Datos de ejemplo calculados respecto a hoy | Un SQL fijo | Siempre hay llegadas y salidas. |
| Recepción elige mantener o recalcular | Recalcular siempre | Puede haber acuerdos de precio con el cliente; queda en la auditoría. |
| Simular antes de cambiar de habitación | Cambiar y avisar después | La confirmación enseña el precio sin guardar nada. |
| Zona o habitación en la misma tabla con `CHECK` | Dos tablas de averías | Una sola lista de partes y la base impide mezclas. |
| Catálogo de objetos en la base de datos | Lista escrita en la página | Se puede buscar, contar y ampliar. |
| `.htaccess` en `data/` | Nada | Impide descargar la base de datos en Apache. |

## Mediciones (reales)
`preparacion/mediciones/rendimiento.txt` (`python3 005-rendimiento.py`). Equipo i7-1185G7, PHP 8.3.6, SQLite 3.45.1, servidor integrado de PHP, 4917 reservas. Mediana de 30 repeticiones:
| Petición | Mediana |
|---|---|
| Disponibles (50 habitaciones con precio) | 1,7 ms |
| Lista de reservas (300 filas) | 1,7 ms |
| Tablero (habitaciones, llegadas, salidas, calendario) | 3,3 ms |
| Dashboard (12 meses, canales, facturación, próximos 14 días) | 70,4 ms |
| Lista de clientes (400 filas) | 1,6 ms |
Primer acceso (crea la base con datos): 578 ms. Comprobación de solape: **0,54 ms con índice y 36,16 ms sin él** (50 comprobaciones). Son medidas locales, sin red.

## Pruebas ejecutadas (en `pruebas/`)
- `001-pruebas base.py`: **109 de 109** (acceso, roles, reservas, concurrencia, seguridad, exportación).
- `002-pruebas adaptaciones.py`: **46 de 46** (vistas, facturas, informes, disparadores, paneles e integración con darkorange).
- `003-pruebas ampliaciones.py`: **53 de 53** (cambio de habitación y de fechas, tarifas, modificar, reservas por habitación, zonas y objetos).
- `004-pruebas interfaz.js`: **47 de 47** con navegador simulado (jsdom) contra el servidor real: arrastrar (calendario y plano), tarifas, posición de la página, confirmación, habitación, buscador, zonas, todas las pantallas de cuatro roles sin errores de JavaScript.
- `005-rendimiento.py`: tiempos y plan de ejecución (`mediciones/`).
- **No probado:** navegador real (aspecto y arrastre con ratón), pantallas táctiles, varios equipos, HTTPS.

## Fallos reales al construir y su corrección
1. El instalador generaba 0 reservas: `"+-365 day"` se interpreta como `+365`. Corregido con `DateTime::modify`.
2. Los datos de ejemplo no dejaban habitaciones libres para las averías: se reservan dos habitaciones sin estancias alrededor de hoy.
3. PHP creaba una cookie de sesión para cualquier visita (incluso sin iniciar sesión). Corregido: no se crean sesiones anónimas.
4. La interfaz fallaba si cambiaba la dirección (`#…`) antes de comprobar la sesión. Protegido.
5. Un mensaje de error de validación mezclaba errores propios y de SQLite: separado en validar y guardar.
6. (De mis pruebas, no del proyecto) un servidor de prueba con hijos sin cerrar hacía que se probara contra código antiguo; ahora se cierra todo el grupo de procesos y se comprueba el puerto. Sobrescribí por error una versión de la prueba de API y la rehíce.
7. Con Apache no se podía entrar si antes se había usado `php -S`: la cookie de sesión de `localhost` era la misma para los dos y Apache no podía abrir el archivo de sesión del otro. Se veía en el registro de errores (`Permission denied`). Corregido dando a la cookie un nombre distinto por puerto.

## Ampliaciones sobre la UD4
Cambio de habitación y de fechas arrastrando (calendario y plano) con elección de tarifa, modificar reservas, reservas desde la habitación, averías en zonas y catálogo de objetos con buscador.

En la ampliación no apareció ningún fallo del programa; sí dos de mis pruebas (no preparaban una habitación individual libre y dejaban la base bloqueada tras un rechazo), corregidos.

## Limitaciones
SQLite admite un solo escritor a la vez; sin HTTPS, doble factor ni recuperación de contraseña; facturación simplificada, sin pagos ni tarifas por canal; arrastrar no alarga estancias y no funciona con el dedo; ingresos repartidos por igual entre noches; las fuentes de Google requieren internet; la contraseña de ejemplo es pública.

## Siguiente mejora
Alargar estancias arrastrando, tarifas por canal y pagos; HTTPS y doble factor; tabla resumen para el dashboard; paso a MySQL; la conexión con tu TFG.
