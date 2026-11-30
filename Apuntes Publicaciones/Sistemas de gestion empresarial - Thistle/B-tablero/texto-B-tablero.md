# Texto: Tablero de recepción

**En una frase:** ver todo el hotel de un vistazo. **Para quién:** recepción.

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
- **Intro:** cola en recepción · qué está libre, qué está sucio, quién llega
- **Para qué sirve:** plano por plantas · colores · llegadas y salidas · calendario de 14 días · reservas desde la habitación · arrastrar al huésped a otra habitación
- **Técnica:** sin librerías · calendario con celdas que ocupan varias noches · una sola petición · datos según el rol
- **Cierre:** no se cambia de semana · no va con el dedo

**Cifras:** 50 habitaciones y 14 días · el tablero responde en 3,3 ms.
**Limitación:** el calendario son 14 días fijos. **Mejora:** navegar por semanas.

## Ejemplo (5 párrafos)
Cuando hay cola en recepción, no hay tiempo de abrir varias pantallas para saber qué habitaciones están libres, cuáles hay que limpiar y quién llega hoy.

Diseñé un tablero que lo junta todo: las 50 habitaciones por plantas, cada estado con su color, las llegadas y salidas de hoy con un botón y un calendario de catorce días donde pulsas una celda para reservar. Al pulsar una habitación salen sus reservas para verlas o modificarlas.

Está hecho sin librerías, con los colores de mi manual de identidad. Cada reserva del calendario es una celda que ocupa tantas columnas como noches. Limpieza ve el estado de las habitaciones, pero no los nombres de los huéspedes, porque el servidor ni siquiera se los envía.

Las pruebas confirman que cada fila del calendario ocupa exactamente catorce columnas y que el tablero responde en pocos milisegundos.

Todavía no se puede cambiar de semana en el calendario, y sería mi siguiente mejora. ¡Gracias por leer!
