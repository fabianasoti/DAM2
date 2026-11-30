# Guion de vídeo: Reparto de cálculo (2 min 30 s)

## Antes de grabar
- Apache en marcha. URL: `http://localhost/Github/DAM2/DAM2/003-Programaci%C3%B3n%20de%20servicios%20y%20procesos/Entrega%20final%20-%20primera%20evaluacion/03-reparto-calculo/proyecto/`
- Abre 4 ventanas del navegador, a ser posible visibles a la vez (una de maestro y tres de esclavo). Si tienes otro ordenador o el móvil en la misma red, mejor: usa la IP del equipo.
- Valores para grabar: 100 ventas por paquete (24 paquetes) y carga 30 000 000. Ensaya antes: debe durar lo bastante para hablar. Si una mesa sale en rojo mientras ese esclavo sigue trabajando, baja la carga.
- Pon las ventanas de esclavo una al lado de otra y a la vista: el navegador frena las pestañas ocultas.
- Pulsa "Reiniciar" antes de grabar.

## Guion
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Maestro | Como corregir exámenes entre varios. |
| 0:20-0:40 | 2 o 3 ventanas de esclavo | Cada navegador es un ayudante. |
| 0:40-1:00 | "Preparar trabajo" | Los paquetes van a las mesas; candado al cogerlos. |
| 1:00-1:20 | Cerrar un esclavo | Mesa en rojo; a los 30 s otro coge su paquete. |
| 1:20-2:00 | Barras y "Comprobado" | La suma coincide con la del archivo. |
| 2:00-2:30 | `php/trabajo.php` | `flock`: nadie coge el mismo paquete. |

## Si algo falla
- No hay más ordenadores: usa varias ventanas.
- Va demasiado rápido: sube la carga a 20 000 000 o baja las filas por paquete.
- La escena no se mueve: pulsa "Reiniciar" y "Preparar trabajo" otra vez, y recarga la página con Ctrl+F5 para no usar archivos antiguos.
- Muestra `pruebas/salida-concurrencia.txt` y `salida-perdido.txt` como evidencia.
