# Guion de vídeo: Dashboard, facturación y datos (2 min 30 s)

## Antes de grabar
- Con Apache: http://localhost/Github/DAM2/DAM2/006-Sistemas%20de%20gesti%C3%B3n%20empresarial/Entrega%20final%20-%20primera%20evaluacion/01-thistle-pms/proyecto/001-login.html
- Contraseña de todos: `Thistle2026!` · usuarios `@cardomarino.example`: `sergio.molina` (recepción), `lucia.ferrer` (admin), `rosa.delgado` (limpieza), `pablo.navarro` (mantenimiento).
- Abre la aplicación (dirección de arriba). Entra como administración o recepción → Informes → Dashboard.
- Ten abierto `api/008-kpis.php` (líneas 32-48) y `servicios/004-exportar programado.php`. Prepara una terminal en `proyecto/`.
- Ensaya la exportación programada: `php "servicios/004-exportar programado.php"` y mira `data/exportaciones/log.txt`.

## Guion
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Dashboard | Respuestas sin hojas de cálculo. |
| 0:20-0:50 | Tarjetas | Ocupación, precio medio e ingresos por habitación. |
| 0:50-1:20 | Gráficas, ratón sobre una barra | 12 meses, cada una con su fórmula. |
| 1:20-1:50 | `008-kpis.php` | Todo sale de consultas SQL. |
| 1:50-2:10 | Facturas e informes para imprimir | La factura se crea sola al check-out. |
| 2:10-2:30 | Exportar y `004-exportar programado.php` | CSV y copia programada, sin contraseñas. |

## Si algo falla
- El dashboard tarda: la consulta mensual tarda unos 70 ms en mi equipo; si ves más, recarga.
- Muestra `mediciones/rendimiento.txt` si quieres hablar de rendimiento.
