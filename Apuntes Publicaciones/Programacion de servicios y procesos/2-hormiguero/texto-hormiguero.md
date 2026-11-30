# Texto: Hormiguero

**En una frase:** hormigas que muestran por qué una página se frena y cómo ayudan los workers. **Para quién:** quien está aprendiendo programación web.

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
- **Intro:** una web que se queda pensando · el botón no responde
- **Para qué sirve:** verlo sin leer código · mover controles · cuantas más cuentas, más lentas
- **Técnica:** un solo hilo · workers que se comunican por mensajes · mismo cálculo con y sin workers · esperar a todos
- **Cierre:** no siempre compensa repartir · memoria compartida

**Cifras:** 1000 hormigas con carga 5000, en tu navegador: **de 7 a 18 FPS** con 8 workers · el cálculo baja de 139 a 49 ms · con carga 0, los workers empeoran (medido aparte con Node: 0,06 frente a 0,36 ms).
**Limitación:** el dibujo sigue en el hilo principal. **Mejora:** memoria compartida para no copiar datos.
**Para grabar:** pon 1000 hormigas y carga 5000, como en tu medición.

## Ejemplo (5 párrafos)
Todos hemos visto una página que se queda "pensando": pulsas un botón y no pasa nada. Cuando estás aprendiendo, cuesta entender por qué ocurre.

Para verlo, hice un hormiguero. Cada hormiga calcula su camino antes de dar un paso, y con tres controles decides cuántas hay, cuánto piensan y cuántos workers reparten el trabajo. Si subes la carga, las hormigas se atascan; si repartes, vuelven a moverse.

El navegador usa un mismo hilo para calcular y dibujar. Los workers son hilos aparte que no comparten variables y hablan por mensajes. Cada uno lleva su grupo de hormigas y la página espera a que terminen todos. Usé el mismo cálculo con y sin workers para que la comparación fuera justa.

En mi navegador, con 1000 hormigas y mucha carga, la animación pasó de 7 fotogramas por segundo sin workers a casi 18 con ocho. Con poca carga pasó lo contrario, porque copiar datos también cuesta.

Aprendí que repartir no siempre compensa. Me gustaría probar memoria compartida para evitar las copias. ¡Gracias por leer!
