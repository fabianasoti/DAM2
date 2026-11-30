# Texto: Reparto de cálculo

**En una frase:** varios ordenadores calculan entre todos las ventas de una cadena de papelerías. **Para quién:** un negocio o aula con muchos datos y varios equipos.

**Ojo:** el profe prohíbe usar IA para limpiar el texto. Los ejemplos son para ver la forma y el tono. No los copies: escribe el tuyo con las frases sueltas.

## Cómo explicarlo
La dueña de cinco papelerías quiere saber cuánto ingresó cada una. Como repartir exámenes para corregir: montones, cada compañero coge uno y al final se suma.

## Qué pide la rúbrica en todos (4 a 6 párrafos)
| Párrafo | Cuántos | Debe tener |
|---|---|---|
| Introducción | 1 | Una necesidad humana, quién la tiene y qué le cuesta. Sin empezar por tecnologías. |
| Para qué sirve | 1-2 | A quién ayuda, qué mejora, un ejemplo de uso y una cifra comprobable. |
| Técnica | 1-2 | Dos decisiones con su porqué y su coste, cómo lo verificaste y dónde se ejecuta. |
| Cierre | 1 | Volver al problema, qué falta, qué mejorarías y dar las gracias. |

**Frase de la IA (opcional, una sola, en la parte técnica):** "Usé un asistente de IA para escribir y probar código; las decisiones fueron mías y revisé los resultados."

## Frases sueltas, cifras y limitación
- **Intro:** muchas ventas · un solo ordenador ocupado
- **Para qué sirve:** ingresos por tienda · producto más vendido · se ve quién tiene cada paquete
- **Técnica:** maestro y esclavos · cola en un archivo · candado `flock` · reasignar a los 30 s · céntimos enteros
- **Cierre:** un solo servidor · sin contraseña · base de datos

**Cifras:** 16 esclavos y 480 paquetes sin ninguno repetido · de 74 s con 1 esclavo a 31 s con 8.
**Limitación:** sin contraseña y con un solo servidor; la carga es artificial. **Mejora:** base de datos e identificar a los esclavos.

## Ejemplo (5 párrafos)
Imagina que tienes cinco papelerías y quieres saber cuánto ha ingresado cada una este mes. Con pocos datos es fácil, pero cuando crecen, un solo ordenador se queda ocupado mucho rato.

Mi aplicación lo reparte como quien corrige exámenes entre compañeros. Un ordenador hace montones de ventas y los demás van cogiendo uno, lo calculan y lo devuelven. En pantalla se ve cada paquete pasar del montón a una mesa y de la mesa a terminados.

Lo delicado es que dos no cojan el mismo paquete, así que un candado de archivo deja pasar a uno cada vez. Si alguien cierra su ventana a medias, a los 30 segundos su paquete se le da a otro. Para sumar sin errores, el dinero se guarda en céntimos.

En las pruebas, con 16 esclavos y 480 paquetes, ninguno se repitió y el total coincidió con el del archivo. Con ocho esclavos el trabajo bajó de 74 a 31 segundos. La carga es simulada, porque 2400 ventas se suman al instante.

Está pensado para un aula: no tiene contraseñas y usa un solo servidor. Lo siguiente sería una base de datos. ¡Gracias por leer!
