# Texto: Procesador de fotos

**En una frase:** aplica un filtro a un lote de fotos sin que la página se congele. **Para quién:** quien prepara catálogos o álbumes.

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
- **Intro:** muchas fotos · la página se queda congelada · no sabes si ha terminado
- **Para qué sirve:** un filtro a todas a la vez · barra de progreso · reloj que sigue · descargar
- **Técnica:** workers · cola de fotos · cada uno coge la siguiente · esperar a todos · C++ con OpenMP como comparación
- **Cierre:** 4 núcleos físicos · dividir cada foto en franjas

**Cifras:** web, 11 660 ms con 1 worker y 3 461 ms con 8 (tu medición) · C++, de 2,2 a 2,8 veces más rápido con 8 hilos.
**Limitación:** con 8 workers no va 8 veces más rápido. **Mejora:** dividir cada foto en franjas.

## Ejemplo (5 párrafos)
Quien prepara un catálogo sabe lo pesado que es aplicar el mismo filtro a decenas de fotos. La página se queda congelada y no sabes si está trabajando o se ha colgado.

Hice un procesador de fotos que permite elegir un lote, escoger un filtro y aplicarlo a todas a la vez. Una barra muestra cuántas van, un reloj sigue corriendo para demostrar que la página responde y al final puedes descargarlas.

El trabajo se reparte entre varios workers, que son hilos aparte del navegador. Las fotos esperan en una cola y cada worker coge la siguiente cuando termina la suya, así ninguno se queda parado. Para comparar, hice la misma tarea en C++ con OpenMP.

En las mediciones con 21 fotos, en el navegador pasó de 11 660 ms con un worker a 3 461 ms con ocho. En C++, ocho hilos fueron entre 2,2 y 2,8 veces más rápidos que uno.

No es ocho veces más rápido porque mi equipo tiene cuatro núcleos físicos. Lo siguiente sería dividir cada foto en franjas. ¡Gracias por leer!
