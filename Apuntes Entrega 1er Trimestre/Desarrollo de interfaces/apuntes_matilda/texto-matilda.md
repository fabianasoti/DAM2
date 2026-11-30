# Texto: Matilda (UD3, componentes visuales)

**En una frase:** un sitio para organizarte y concentrarte, hecho con componentes propios que se pueden reutilizar. **Para quién:** quien estudia, trabaja o lleva proyectos propios.

**Ojo:** el profe prohíbe usar IA para limpiar el texto. El ejemplo es para ver la forma y el tono. No lo copies: escribe el tuyo con las frases sueltas.

## Qué pide la rúbrica (4 a 6 párrafos)
| Párrafo | Cuántos | Debe tener |
|---|---|---|
| Introducción | 1 | Una necesidad humana, quién la tiene y qué le cuesta. Sin empezar por tecnologías. |
| Para qué sirve | 1-2 | A quién ayuda, qué mejora, un ejemplo de uso y una cifra comprobable. |
| Técnica | 1-2 | Dos decisiones con su porqué y su coste, cómo lo verificaste y dónde se ejecuta. |
| Cierre | 1 | Volver al problema, qué falta, qué mejorarías y dar las gracias. |

**Frase de la IA (opcional, una sola, en la parte técnica):** "Usé un asistente de IA para escribir y probar código; las decisiones fueron mías y revisé los resultados."

## Frases sueltas, cifras y limitación
- **Intro:** pendientes en papeles y en la cabeza · fechas que se pasan · estudias y no sabes cuánto
- **Para qué sirve:** tareas, agenda, apuntes y tiempo en un solo sitio · métodos de concentración explicados · añadir una tarea desde cualquier pantalla · rachas y logros
- **Técnica:** cinco componentes con valores por defecto · cada uno avisa con eventos · estilos aislados · el temporizador usa la hora real · empaquetado con npm
- **Cierre:** sin cuentas ni sincronización · inicio personalizable · móvil

**Cifras:** 5 componentes (temporizador, anillo de progreso, racha, insignia y kanban) · 5 métodos de concentración · **35 pruebas unitarias** (las viste 35 de 35 en tu navegador).
**Decisión y coste 1:** componentes web sin librerías: se reutilizan en cualquier página, a cambio de escribir yo lo que una librería daría hecho.
**Decisión y coste 2:** los datos se quedan en el navegador: no hace falta cuenta ni servidor, pero no pasan a otro equipo (hay copia descargable).
**Fallo encontrado y corregido:** al confirmar un borrado no pasaba nada; lo detectó la prueba que recorre la aplicación y se corrigió.
**Cambio tras probarla yo:** las "notas sueltas" no se entendían y las quité: ahora todo son libretas.
**Limitación:** si recargas con el temporizador en marcha, ese bloque se pierde. **Mejora:** inicio como una pizarra con pegatinas, frases propias y widgets; y una aplicación para móvil.

## Ejemplo (5 párrafos)
Cuando llevas a la vez clases, trabajo y algún proyecto propio, los pendientes acaban repartidos entre papeles, el móvil y la memoria. Lo que se pierde no es solo una fecha, también la sensación de saber por dónde vas.

Hice Matilda para tenerlo en un sitio. Apuntas tareas y las mueves de "por hacer" a "hecho", tienes agenda y libretas, y eliges cómo concentrarte: cada método explica para qué tipo de tarea conviene. El tiempo que dedicas queda guardado en la tarea, así que al terminar sabes cuánto te costó.

La construí con cinco componentes propios. Cada uno funciona sin configurarlo, avisa con eventos cuando pasa algo y tiene sus estilos aislados, así que puedo llevármelo a otra página; los empaqueté con npm. A cambio de no usar librerías, tuve que escribirlos enteros. El temporizador calcula con la hora real, para no atrasarse si la pestaña queda en segundo plano.

Lo comprobé con 35 pruebas unitarias que se ejecutan en el navegador. Todo se guarda en el propio equipo: no pide cuenta, pero tampoco sincroniza.

Me gustaría que el inicio fuera como una pizarra que cada persona compone a su gusto, y llevarlo al móvil. Organizarse no arregla el día entero, pero ayuda a ir un paso a la vez. ¡Gracias por leer!
