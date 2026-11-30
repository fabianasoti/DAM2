# Guion de vídeo: Reservas y cambio de habitación (2 min 30 s)

## Antes de grabar
- Con Apache: http://localhost/Github/DAM2/DAM2/006-Sistemas%20de%20gesti%C3%B3n%20empresarial/Entrega%20final%20-%20primera%20evaluacion/01-thistle-pms/proyecto/001-login.html
- Contraseña de todos: `Thistle2026!` · usuarios `@cardomarino.example`: `sergio.molina` (recepción), `lucia.ferrer` (admin), `rosa.delgado` (limpieza), `pablo.navarro` (mantenimiento).
- Abre la aplicación (dirección de arriba). Entra como `sergio.molina@cardomarino.example` (contraseña `Thistle2026!`).
- Ten abiertos `api/005-reservas.php` (líneas 132-166 y 244-281) y `data/001-schema.sql` (líneas 124-150) en el editor, y `preparacion/pruebas/salida-001-base.txt`.
- Ensaya antes: elige unas fechas de aquí a dos semanas para tener varias habitaciones libres, y apunta una habitación que reservarás dos veces.
- Si usas Apache, la base se crea al primer acceso solo si PHP tiene SQLite y `data/` es escribible.

## Guion
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Reservas | El problema de reservar dos veces. |
| 0:20-1:00 | "Nueva reserva" y buscar | Solo salen las libres, con precio por temporada. |
| 1:00-1:30 | Elegir cliente y confirmar | El servidor calcula el importe. |
| 1:30-1:50 | Tablero: **arrastrar** una reserva a otra fila o hacia un lado | Cambio habitación o fechas; elijo tarifa y confirmo. |
| 1:50-2:05 | Repetir habitación y fechas ocupadas | La rechaza. |
| 2:05-2:30 | `005-reservas.php` y `001-schema.sql` | Transacción y disparador; límites. |

## Si algo falla
- No sale ninguna habitación libre: elige otras fechas o cancela una reserva futura.
- No conecta con la base: muestra `salida-001-base.txt` y explica el mensaje de error.
- Anota el importe y las noches que veas para el texto.
