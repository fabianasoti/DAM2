# Chuleta de posts: ERP hotelero Thistle (Sistemas de gestión empresarial)

4 posts, uno por aspecto, del mismo proyecto: reservas, tablero, dashboard y seguridad.

**Texto:** el profe permite usar IA para los párrafos del post. Abajo, en cada proyecto, está el post listo para copiar.

## Qué pide la rúbrica en todos (4 a 6 párrafos)
| Párrafo | Cuántos | Debe tener |
|---|---|---|
| Introducción | 1 | Una necesidad humana, quién la tiene y qué le cuesta. Sin empezar por tecnologías. |
| Para qué sirve | 1-2 | A quién ayuda, qué mejora, un ejemplo de uso y una cifra comprobable. |
| Técnica | 1-2 | Dos decisiones con su porqué y su coste, cómo lo verificaste y dónde se ejecuta. |
| Cierre | 1 | Volver al problema, qué falta, qué mejorarías y dar las gracias. |

## Antes de grabar cualquiera
Desde `01-thistle-pms/proyecto/`: `php -S localhost:8000` y abrir `http://localhost:8000/001-login.html`. Contraseña de todos: `Thistle2026!`
- Recepción: `sergio.molina@cardomarino.example` · Admin: `lucia.ferrer@…`
- Limpieza: `rosa.delgado@…` · Mantenimiento: `pablo.navarro@…`

---

# A. Reservas y cambio de habitación

**En una frase:** reservar habitaciones sin que dos personas acaben en la misma. **Para quién:** la recepción de un hotel pequeño.

## Vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Reservas | El problema de reservar dos veces. |
| 0:20-1:00 | "Nueva reserva" y buscar | Solo salen las libres, con precio por temporada. |
| 1:00-1:30 | Elegir cliente y confirmar | El servidor calcula el importe. |
| 1:30-1:50 | Tablero: **arrastrar** una reserva a otra fila o hacia un lado | Cambio habitación o fechas; elijo tarifa y confirmo. |
| 1:50-2:05 | Repetir habitación y fechas ocupadas | La rechaza. |
| 2:05-2:30 | `005-reservas.php` y `001-schema.sql` | Transacción y disparador; límites. |

## Frases sueltas
- **Intro:** hoja de cálculo · huésped en la puerta · habitación ya ocupada
- **Para qué sirve:** disponibilidad · precio por noche y temporada · arrastrar para cambiar habitación o fechas · elegir entre mantener o recalcular · modificar fechas · check-in y check-out cambian la habitación
- **Técnica:** transacción · disparador en la base de datos · estados permitidos · simular antes de guardar · índice
- **Cierre:** no se alargan estancias arrastrando · no va con el dedo · sin pagos

**Cifras:** 12 reservas a la vez de la misma habitación, 1 aceptada · comprobación de 36 ms a 0,54 ms con índice (casi 5000 reservas) · de dos cambios a la vez a una habitación, 1 aceptado.
**Limitación:** el arrastre no va con el dedo; sin pagos. **Mejora:** alargar estancias arrastrando.

## Post para LinkedIn
**¿Te imaginas llegar a un hotel, maleta en mano, y que tu habitación ya esté ocupada?** En un hotel pequeño, una reserva duplicada suele descubrirse justo así, y revisar a ojo una hoja de cálculo no es una forma fiable de evitarlo.

He desarrollado un sistema de gestión para un hotel ficticio en el que recepción elige las fechas y solo ve las habitaciones libres, con el precio de cada noche según la temporada. Si un huésped quiere cambiar de habitación o de fechas, se arrastra su reserva en el calendario y, antes de guardar, se elige entre mantener el precio o recalcularlo.

Lo más importante era que no se colara ningún solape. Está hecho con PHP y SQLite, y el servidor comprueba la disponibilidad dentro de una **transacción**. Además puse un disparador en la base de datos: es repetir la comprobación, sí, pero protege aunque falle el resto. Para construirlo partí de lo que hemos visto en clase. La IA ha sido una herramienta de apoyo estupenda.

En las pruebas lancé **doce reservas a la vez para la misma habitación y solo se aceptó una**. Y con casi cinco mil reservas de ejemplo, un índice bajó una tanda de 50 comprobaciones de 36 milisegundos a menos de 1.

Todavía no se puede cobrar, ni alargar una estancia arrastrando, ni arrastrar con el dedo en una pantalla táctil. Es por donde quiero seguir, para que en recepción haya cada vez menos sustos. ¡Gracias por leerme!

---

# B. Tablero de recepción

**En una frase:** ver todo el hotel de un vistazo. **Para quién:** recepción.

## Vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Tablero | Saber qué pasa sin abrir cinco pantallas. |
| 0:20-0:50 | Plano y leyenda | Cada color es un estado. |
| 0:50-1:20 | Llegadas y salidas de hoy | Check-in solo si la habitación está lista. |
| 1:20-1:35 | Arrastrar una habitación ocupada a una libre y pulsarla | Cambio al huésped; salen sus reservas. |
| 1:35-1:50 | Calendario, pulsar celda vacía | Reservar desde el calendario. |
| 1:50-2:30 | Entrar como limpieza | No ve nombres; el servidor no los envía. |

## Frases sueltas
- **Intro:** cola en recepción · qué está libre, qué está sucio, quién llega
- **Para qué sirve:** plano por plantas · colores · llegadas y salidas · calendario de 14 días · reservas desde la habitación · arrastrar al huésped a otra habitación
- **Técnica:** sin librerías · calendario con celdas que ocupan varias noches · una sola petición · datos según el rol
- **Cierre:** no se cambia de semana · no va con el dedo

**Cifras:** 50 habitaciones y 14 días · el tablero responde en 3,3 ms.
**Limitación:** el calendario son 14 días fijos. **Mejora:** navegar por semanas.

## Post para LinkedIn
**¿Cuántas pantallas tendrías que abrir para saber qué habitación puedes dar ahora mismo?** Cuando hay cola en recepción no hay tiempo para buscar qué está libre, qué falta por limpiar y quién llega hoy, y mientras tanto el huésped espera.

Por eso he diseñado un tablero que lo junta todo, dentro del sistema de gestión de un hotel ficticio. Se ven las 50 habitaciones por plantas, cada estado con su color, las llegadas y salidas de hoy con su botón y un calendario de catorce días donde pulsas una celda vacía para reservar. Y si hay que cambiar a un huésped de habitación, lo arrastras a una libre.

Funciona en el navegador, con PHP y SQLite por detrás. Decidí traer **todo en una sola petición**, para que lo que se ve corresponda al mismo momento. También cuidé quién ve qué: limpieza ve el estado de las habitaciones, pero no los nombres de los huéspedes. No es que estén escondidos, es que el servidor ni siquiera los envía. Partí de lo visto en clase, y la IA ha sido una gran herramienta de apoyo.

Las pruebas, con un navegador simulado, confirman que cada fila del calendario ocupa justo sus catorce columnas, y el servidor prepara los datos del tablero en **unos 3 milisegundos** en mi equipo.

De momento el calendario no deja pasar a otras semanas ni se puede arrastrar con el dedo. Cambiar de semana es lo primero que añadiría, para que en recepción puedan responder también a quien pregunta por el mes que viene. ¡Gracias por leerme!

---

# C. Dashboard, facturación y datos

**En una frase:** saber cómo va el negocio con cifras reales. **Para quién:** la dirección del hotel.

## Vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Dashboard | Respuestas sin hojas de cálculo. |
| 0:20-0:50 | Tarjetas | Ocupación, precio medio e ingresos por habitación. |
| 0:50-1:20 | Gráficas, ratón sobre una barra | 12 meses, cada una con su fórmula. |
| 1:20-1:50 | `008-kpis.php` | Todo sale de consultas SQL. |
| 1:50-2:10 | Facturas e informes para imprimir | La factura se crea sola al check-out. |
| 2:10-2:30 | Exportar y `004-exportar programado.php` | CSV y copia programada, sin contraseñas. |

## Frases sueltas
- **Intro:** cuánta ocupación · a qué precio · qué canal trae más
- **Para qué sirve:** doce meses · próximos 14 días · factura automática · informes para imprimir · exportar
- **Técnica:** consultas SQL · gráficas SVG propias · exportación programada · sin contraseñas · disparador que crea la factura y no deja cambiarla
- **Cierre:** sin comparación interanual · tabla resumen

**Vocabulario:** ADR = precio medio por noche vendida · RevPAR = ingresos por habitación disponible.
**Cifras:** responde en 70 ms con casi 5000 reservas · 12 meses comprobados con un cálculo aparte.
**Limitación:** no compara con el año anterior. **Mejora:** comparación interanual.

## Post para LinkedIn
**¿Sabrías decir ahora mismo cómo le fue a tu negocio el mes pasado?** Quien dirige un hotel necesita saber cuánto se ha ocupado, a qué precio y por dónde llegan las reservas. Si eso está repartido en hojas sueltas, cada pregunta es un buen rato de buscar y sumar.

He desarrollado un panel que enseña la ocupación, el precio medio por noche y los ingresos por habitación de los últimos doce meses, los ingresos por canal y las habitaciones ocupadas en las próximas dos semanas. Además, la factura se crea sola al hacer el check-out, hay informes para imprimir y los datos se pueden exportar.

Forma parte de una aplicación web con PHP y SQLite. Preferí que las cuentas las haga la base de datos con **consultas SQL**, en lugar de mandar todas las reservas al navegador, aunque las consultas salgan más complicadas. Debajo de cada gráfica está la fórmula, para que no haya que creerse la cifra porque sí, y las exportaciones nunca incluyen contraseñas. Me he basado en lo que hemos visto en clase, y la IA ha sido una excelente herramienta de apoyo.

Para fiarme de los números, comparé los doce meses con otro cálculo hecho aparte, noche a noche, y **coincidieron**. Con casi cinco mil reservas de ejemplo, el panel responde en unos 70 milisegundos.

Tiene límites: reparte el precio de cada estancia a partes iguales entre sus noches y todavía no compara con el año anterior. Esa comparación va la primera en mi lista, porque saber cómo fue el mes ayuda más si sabes con qué compararlo. ¡Gracias por leerme!

---

# D. Seguridad, roles y mantenimiento

**En una frase:** cada persona ve y hace solo lo que le toca. **Para quién:** el personal del hotel.

## Vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Login | No todos deben ver lo mismo. |
| 0:20-0:50 | 5 intentos mal (usa `irene.campos@…`) | Se bloquea, aunque luego sea la buena. |
| 0:50-1:20 | Limpieza resuelve un parte | La habitación queda disponible. |
| 1:20-1:35 | Avisar avería en la piscina, buscar "agua" | Zonas comunes y buscador de objetos. |
| 1:35-1:50 | Avería urgente en una habitación | La habitación se bloquea. |
| 1:50-2:30 | Auditoría y `002-sesion.php` | Contraseñas cifradas y registro. |

## Frases sueltas
- **Intro:** recepción, limpieza, mantenimiento · datos de huéspedes
- **Para qué sirve:** cada rol lo suyo · avisar en habitaciones o zonas · elegir qué se ha roto · avería que bloquea · limpieza que libera · saber quién hizo qué
- **Técnica:** contraseñas cifradas · bloqueo tras 5 intentos · permisos en el servidor · consultas preparadas
- **Cierre:** falta HTTPS y doble factor

**Cifras:** 5 intentos y bloqueo de 10 minutos · 17 zonas y 41 objetos · 255 comprobaciones correctas.
**Limitación:** sin HTTPS ni recuperación de contraseña. **Mejora:** doble factor.

## Post para LinkedIn
**¿Dejarías que cualquiera en un hotel pudiera ver los datos de todos los huéspedes?** Allí trabaja gente muy distinta, como recepción, limpieza, mantenimiento y dirección. No todos necesitan ver lo mismo, y cuando algo falla viene bien saber quién hizo qué.

En el sistema de gestión que he desarrollado para un hotel ficticio, cada persona entra con su cuenta y su rol decide lo que ve. Limpieza sabe qué habitaciones preparar y mantenimiento ve las averías. Se puede avisar de una avería en una habitación o en una zona común buscando qué se ha roto, y si es grave y está en una habitación, esta se bloquea hasta que se arregle.

Es una aplicación web con PHP y SQLite, y tenía claro que esconder un botón no protege nada, así que **los permisos se comprueban en el servidor**. Las contraseñas se guardan como hash y, tras cinco intentos fallidos, la cuenta se bloquea diez minutos; el inconveniente es que alguien podría bloquear a otra persona a propósito. Me basé en lo aprendido en clase, y la IA también ha sido una excelente herramienta de apoyo.

En las pruebas cada rol accedió solo a lo suyo y el bloqueo aguantó **incluso con la contraseña correcta**. También salió un fallo, se creaban sesiones a visitantes sin identificar, y lo dejé corregido.

Para usarlo en un hotel de verdad faltaría cifrar la conexión con HTTPS, añadir doble factor y poder recuperar la contraseña. Es un paso más hacia mi proyecto final, y los datos de los huéspedes merecen que lo haga bien. ¡Gracias por leerme!
