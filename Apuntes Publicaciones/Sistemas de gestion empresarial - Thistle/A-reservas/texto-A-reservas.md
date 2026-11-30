# Texto: Reservas y cambio de habitación

**En una frase:** reservar habitaciones sin que dos personas acaben en la misma. **Para quién:** la recepción de un hotel pequeño.

**Ojo:** el profe prohíbe usar IA para limpiar el texto. Los ejemplos son para ver la forma y el tono. No los copies: escribe el tuyo con las frases sueltas.

## Qué pide la rúbrica en todos (4 a 6 párrafos)
| Párrafo | Cuántos | Debe tener |
|---|---|---|
| Introducción | 1 | Una necesidad humana, quién la tiene y qué le cuesta. Sin empezar por tecnologías. |
| Para qué sirve | 1-2 | A quién ayuda, qué mejora, un ejemplo de uso y una cifra comprobable. |
| Técnica | 1-2 | Dos decisiones con su porqué y su coste, cómo lo verificaste y dónde se ejecuta. |
| Cierre | 1 | Volver al problema, qué falta, qué mejorarías y dar las gracias. |

**Frase de la IA (opcional, una sola, en la parte técnica):** "Usé un asistente de IA para escribir y probar código; las decisiones fueron mías y revisé los resultados."

## Frases sueltas, cifras y limitación
- **Intro:** hoja de cálculo · huésped en la puerta · habitación ya ocupada
- **Para qué sirve:** disponibilidad · precio por noche y temporada · arrastrar para cambiar habitación o fechas · elegir entre mantener o recalcular · modificar fechas · check-in y check-out cambian la habitación
- **Técnica:** transacción · disparador en la base de datos · estados permitidos · simular antes de guardar · índice
- **Cierre:** no se alargan estancias arrastrando · no va con el dedo · sin pagos

**Cifras:** 12 reservas a la vez de la misma habitación, 1 aceptada · comprobación de 36 ms a 0,54 ms con índice (casi 5000 reservas) · de dos cambios a la vez a una habitación, 1 aceptado.
**Limitación:** el arrastre no va con el dedo; sin pagos. **Mejora:** alargar estancias arrastrando.

## Ejemplo (5 párrafos)
En un hotel pequeño, reservar dos veces la misma habitación se descubre cuando ya hay un huésped en la puerta. Evitarlo a base de revisar una hoja de cálculo no es fiable.

En mi ERP hotelero, recepción elige las fechas y ve solo las habitaciones libres, con el precio según la temporada de cada noche. Si alguien pide cambiar de habitación o de fechas, arrastra su reserva en el calendario, elige entre mantener el precio o recalcularlo y confirma.

Antes de guardar, el servidor valida las fechas y comprueba la disponibilidad dentro de una transacción. Además, la base de datos tiene un disparador que impide dos reservas que se pisen, aunque falle el resto. Está hecho con PHP y SQLite.

En las pruebas, de doce peticiones a la vez para la misma habitación se aceptó una. Con casi cinco mil reservas, un índice bajó la comprobación de 36 a menos de 1 milisegundo.

Aún no permite cobrar ni arrastrar con el dedo. Es la base de algo que quiero seguir ampliando. ¡Gracias por leer!
