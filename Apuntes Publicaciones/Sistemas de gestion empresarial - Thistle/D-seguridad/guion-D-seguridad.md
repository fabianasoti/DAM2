# Guion de vídeo: Seguridad, roles y mantenimiento (2 min 30 s)

## Antes de grabar
- Con Apache: http://localhost/Github/DAM2/DAM2/006-Sistemas%20de%20gesti%C3%B3n%20empresarial/Entrega%20final%20-%20primera%20evaluacion/01-thistle-pms/proyecto/001-login.html
- Contraseña de todos: `Thistle2026!` · usuarios `@cardomarino.example`: `sergio.molina` (recepción), `lucia.ferrer` (admin), `rosa.delgado` (limpieza), `pablo.navarro` (mantenimiento).
- Abre la aplicación (dirección de arriba). Tres ventanas: recepción, limpieza y administración (usa ventanas privadas distintas para no compartir sesión).
- Ten abiertos `api/002-sesion.php` (líneas 20-58) y la vista Auditoría.
- Ensaya el bloqueo con `irene.campos@cardomarino.example`: cinco contraseñas mal, y luego la buena.

## Guion
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Login | No todos deben ver lo mismo. |
| 0:20-0:50 | 5 intentos mal (usa `irene.campos@…`) | Se bloquea, aunque luego sea la buena. |
| 0:50-1:20 | Limpieza resuelve un parte | La habitación queda disponible. |
| 1:20-1:35 | Avisar avería en la piscina, buscar "agua" | Zonas comunes y buscador de objetos. |
| 1:35-1:50 | Avería urgente en una habitación | La habitación se bloquea. |
| 1:50-2:30 | Auditoría y `002-sesion.php` | Contraseñas cifradas y registro. |

## Si algo falla
- Si te bloqueas tú: espera 10 minutos o borra `proyecto/data/003-thistle.db` y vuelve a entrar (se crea sola).
- No hay averías: créala desde Operaciones → Averías.
- No enseñes contraseñas reales en pantalla: las de ejemplo son públicas.
