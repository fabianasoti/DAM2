# Texto: Dashboard, facturación y datos

**En una frase:** saber cómo va el negocio con cifras reales. **Para quién:** la dirección del hotel.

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
- **Intro:** cuánta ocupación · a qué precio · qué canal trae más
- **Para qué sirve:** doce meses · próximos 14 días · factura automática · informes para imprimir · exportar
- **Técnica:** consultas SQL · gráficas SVG propias · exportación programada · sin contraseñas · disparador que crea la factura y no deja cambiarla
- **Cierre:** sin comparación interanual · tabla resumen

**Vocabulario:** ADR = precio medio por noche vendida · RevPAR = ingresos por habitación disponible.
**Cifras:** responde en 70 ms con casi 5000 reservas · 12 meses comprobados con un cálculo aparte.
**Limitación:** no compara con el año anterior. **Mejora:** comparación interanual.

## Ejemplo (5 párrafos)
Quien dirige un hotel necesita saber cuánto se ha ocupado, a qué precio medio y qué canal trae más reservas. Si la información está en hojas sueltas, cada pregunta lleva un buen rato.

Mi panel muestra ocupación, precio medio por noche e ingresos por habitación de los últimos doce meses, los ingresos por canal y las habitaciones ocupadas en las próximas dos semanas. Al hacer el check-out se crea la factura sola, hay informes para imprimir y los datos se pueden exportar.

Todo se calcula con consultas SQL, y bajo cada gráfica está la fórmula. Las gráficas están dibujadas a mano, sin librerías. Una tarea programada hace copias en CSV y JSON, que nunca incluyen contraseñas.

Los doce meses se compararon con un cálculo hecho aparte y coincidieron. El panel responde en unos 70 milisegundos con casi cinco mil reservas de ejemplo.

Todavía no compara con el año anterior, y sería lo siguiente que añadiría. ¡Gracias por leer!
