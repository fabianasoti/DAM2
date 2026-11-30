# Ficha: Thistle PMS (ERP hotelero, común a los 4 aspectos)

## Problema y para quién (hipótesis, tú confirmas)
- Problema: un hotel pequeño gestiona reservas, habitaciones y averías con hojas de cálculo y avisos sueltos; hay riesgo de reservar dos veces una habitación, de meter a un huésped en una habitación sucia y de que nadie sepa cómo va el negocio.
- Quién lo sufre (hipótesis): recepción, limpieza, mantenimiento y dirección de un hotel de unas 50 habitaciones.
- Contexto: es tu ERP de la UD4 ampliado y el paso previo a tu TFG (RoomOps). No invento qué hará RoomOps; dime cómo conectarlo.
- **Confirma tú:** este escenario, y que el hotel ficticio se llame "Hotel Cardo Marino" (se cambia en `data/002-config.json`).
- No he hablado con usuarios reales: en el texto no digas que lo has hecho.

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

## Evidencia por competencia
| Competencia | Evidencia | ¿Hay? |
|---|---|---|
| 1 Arquitectura | Cliente-servidor, API por módulo, CRUD genérico, permisos en el servidor, alternativas | Sí (aspectos A, B, D) |
| 2 Orquestación de IA | La aplicación no usa IA; solo cómo la has desarrollado | **No** (salvo que cuentes tu proceso con el asistente) |
| 3 Seguridad y verificación | Contraseñas cifradas, bloqueo, roles, consultas preparadas, CSRF, 255 comprobaciones | Sí (aspecto D y todos) |
| 4 Ingeniería de datos | Modelo de 11 tablas y 4 vistas, restricciones, disparadores, transacciones, SQL analítico, auditoría, exportación | Sí (aspectos A y C) |
| 5 Infraestructura | PHP + SQLite, instalador, exportación con cron, `.htaccess`, dependencia de `php-sqlite3` | Parcial (sin despliegue real ni HTTPS) |
| 6 Lógica de negocio | Disponibilidad, tarifas por temporada, check-in/out, ADR y RevPAR | Sí (hipótesis de usuario) |
| 7 Comunicación | Vídeos y textos (uno por aspecto) | Sí |
