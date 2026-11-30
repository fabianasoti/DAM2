# Texto: Chat con IA local

**En una frase:** un chat cuyas respuestas calcula una IA en la propia red. **Para quién:** un aula u oficina que no quiere enviar sus preguntas fuera.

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
- **Intro:** preguntas internas · no quiero enviarlas a un servicio externo
- **Para qué sirve:** chat web · aviso de IAs conectadas · quién respondió y cuánto tardó
- **Técnica:** WebSocket · servidor que reparte · IAs como programas aparte · Ollama · clave por rol · límites
- **Cierre:** sin cifrado ni historial · `wss` y cuentas

**Cifras:** con `gemma3:4b`, respuestas de 2 a 9,5 s (3 preguntas) · 15 pruebas del servidor.
**Limitación:** la conexión no va cifrada. **Mejora:** `wss` y una cuenta por usuario.

## Ejemplo (5 párrafos)
Muchas personas usan asistentes de IA, pero no todo se puede escribir en ellos: apuntes, datos de clientes o dudas internas. Enviarlo fuera no siempre es buena idea.

Por eso hice un chat de aula en el que contesta una IA que funciona en un ordenador de la misma red. Entras con tu nombre y una clave, preguntas, y la respuesta indica qué IA contestó y cuánto tardó.

Un servidor WebSocket mantiene las conexiones abiertas y reparte cada pregunta a la IA con menos trabajo. Cada IA es un programa aparte que usa Ollama, así que se pueden añadir más. Hay una clave distinta para usuarios y para IAs, y límites para no saturar el sistema.

Pasó quince pruebas, como claves incorrectas o una IA que se cae con una pregunta pendiente. Con el modelo real, las respuestas tardaron entre 2 y 10 segundos en mi equipo.

Todavía no cifra la conexión ni guarda historial. Lo siguiente sería cifrarla y dar una cuenta a cada persona. ¡Gracias por leer!
