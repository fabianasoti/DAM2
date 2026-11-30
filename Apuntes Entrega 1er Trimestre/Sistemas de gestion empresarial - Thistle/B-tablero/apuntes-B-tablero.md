# 6 de 8: Thistle: tablero de recepción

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

**En este vídeo:** entra como recepción y ve a Recepción → Tablero; limpieza (Rosa) en una ventana privada.

## Antes de grabar
- Busca una llegada de hoy con la habitación disponible (botón activo) y otra con la habitación sucia u ocupada (botón desactivado).

## Guion de vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Tablero | Saber qué pasa sin abrir cinco pantallas. |
| 0:20-0:50 | Plano y leyenda | Cada color es un estado. |
| 0:50-1:20 | Llegadas y salidas de hoy | Check-in solo si la habitación está lista. |
| 1:20-1:35 | Arrastrar una habitación ocupada a una libre y pulsarla | Cambio al huésped; salen sus reservas. |
| 1:35-1:50 | Calendario, pulsar celda vacía | Reservar desde el calendario. |
| 1:50-2:30 | Entrar como limpieza | No ve nombres; el servidor no los envía. |

**Si algo falla**
- No hay llegadas hoy: crea una desde "Nueva reserva".
- Se queda cargando: recarga y comprueba que Apache sigue activo.

## Texto de la publicación

**¿Cuántas pantallas tendrías que abrir para saber qué habitación puedes dar ahora mismo?** Cuando hay cola en recepción no hay tiempo para buscar qué está libre, qué falta por limpiar y quién llega hoy, y mientras tanto el huésped espera.

Por eso he diseñado un tablero que lo junta todo, dentro del sistema de gestión de un hotel ficticio. Se ven las 50 habitaciones por plantas, cada estado con su color, las llegadas y salidas de hoy con su botón y un calendario de catorce días donde pulsas una celda vacía para reservar. Y si hay que cambiar a un huésped de habitación, lo arrastras a una libre.

Funciona en el navegador, con PHP y SQLite por detrás. Decidí traer **todo en una sola petición**, para que lo que se ve corresponda al mismo momento. También cuidé quién ve qué: limpieza ve el estado de las habitaciones, pero no los nombres de los huéspedes. No es que estén escondidos, es que el servidor ni siquiera los envía. Partí de lo visto en clase, y la IA ha sido una gran herramienta de apoyo.

Las pruebas, con un navegador simulado, confirman que cada fila del calendario ocupa justo sus catorce columnas, y el servidor prepara los datos del tablero en **unos 3 milisegundos** en mi equipo.

De momento el calendario no deja pasar a otras semanas ni se puede arrastrar con el dedo. Cambiar de semana es lo primero que añadiría, para que en recepción puedan responder también a quien pregunta por el mes que viene. ¡Gracias por leerme!
