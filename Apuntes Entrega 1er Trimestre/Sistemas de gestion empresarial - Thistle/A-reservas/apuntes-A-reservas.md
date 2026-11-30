# 5 de 8: Thistle: reservas y cambio de habitación

## Acceso
**Tener iniciado:** Apache. No hace falta nada más.

```bash
sudo service apache2 start
```

**URL:**

```
http://localhost/Github/DAM2/DAM2/006-Sistemas%20de%20gesti%C3%B3n%20empresarial/Entrega%20final%20-%20primera%20evaluacion/01-thistle-pms/proyecto/001-login.html
```

**Contraseña de todos:** `Thistle2026!`

| Rol | Usuario |
|---|---|
| Recepción | `sergio.molina@cardomarino.example` |
| Recepción (segunda) | `irene.campos@cardomarino.example` |
| Administración | `lucia.ferrer@cardomarino.example` |
| Limpieza | `rosa.delgado@cardomarino.example` |
| Mantenimiento | `pablo.navarro@cardomarino.example` |

**En este vídeo:** entra como recepción (Sergio).

## Antes de grabar
- Ten abiertos `api/005-reservas.php` (líneas 132-166 y 244-281), `data/001-schema.sql` (líneas 124-150) y `preparacion/pruebas/salida-001-base.txt`.
- Elige fechas de aquí a dos semanas, para tener habitaciones libres.
- Apunta una habitación que vayas a reservar dos veces.

## Guion de vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Reservas | El problema de reservar dos veces. |
| 0:20-1:00 | "Nueva reserva" y buscar | Solo salen las libres, con precio por temporada. |
| 1:00-1:30 | Elegir cliente y confirmar | El servidor calcula el importe. |
| 1:30-1:50 | Tablero: **arrastrar** una reserva a otra fila o hacia un lado | Cambio habitación o fechas; elijo tarifa y confirmo. |
| 1:50-2:05 | Repetir habitación y fechas ocupadas | La rechaza. |
| 2:05-2:30 | `005-reservas.php` y `001-schema.sql` | Transacción y disparador; límites. |

**Si algo falla**
- No sale ninguna habitación libre: elige otras fechas o cancela una reserva futura.
- No conecta con la base: enseña `salida-001-base.txt`.

## Texto de la publicación

**¿Te imaginas llegar a un hotel, maleta en mano, y que tu habitación ya esté ocupada?** En un hotel pequeño, una reserva duplicada suele descubrirse justo así, y revisar a ojo una hoja de cálculo no es una forma fiable de evitarlo.

He desarrollado un sistema de gestión para un hotel ficticio en el que recepción elige las fechas y solo ve las habitaciones libres, con el precio de cada noche según la temporada. Si un huésped quiere cambiar de habitación o de fechas, se arrastra su reserva en el calendario y, antes de guardar, se elige entre mantener el precio o recalcularlo.

Lo más importante era que no se colara ningún solape. Está hecho con PHP y SQLite, y el servidor comprueba la disponibilidad dentro de una **transacción**. Además puse un disparador en la base de datos: es repetir la comprobación, sí, pero protege aunque falle el resto. Para construirlo partí de lo que hemos visto en clase. La IA ha sido una herramienta de apoyo estupenda.

En las pruebas lancé **doce reservas a la vez para la misma habitación y solo se aceptó una**. Y con casi cinco mil reservas de ejemplo, un índice bajó una tanda de 50 comprobaciones de 36 milisegundos a menos de 1.

Todavía no se puede cobrar, ni alargar una estancia arrastrando, ni arrastrar con el dedo en una pantalla táctil. Es por donde quiero seguir, para que en recepción haya cada vez menos sustos. ¡Gracias por leerme!
