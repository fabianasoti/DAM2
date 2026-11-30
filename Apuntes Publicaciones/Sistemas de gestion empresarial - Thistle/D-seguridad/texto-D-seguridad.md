# Texto: Seguridad, roles y mantenimiento

**En una frase:** cada persona ve y hace solo lo que le toca. **Para quién:** el personal del hotel.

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
- **Intro:** recepción, limpieza, mantenimiento · datos de huéspedes
- **Para qué sirve:** cada rol lo suyo · avisar en habitaciones o zonas · elegir qué se ha roto · avería que bloquea · limpieza que libera · saber quién hizo qué
- **Técnica:** contraseñas cifradas · bloqueo tras 5 intentos · permisos en el servidor · consultas preparadas
- **Cierre:** falta HTTPS y doble factor

**Cifras:** 5 intentos y bloqueo de 10 minutos · 17 zonas y 41 objetos · 255 comprobaciones correctas.
**Limitación:** sin HTTPS ni recuperación de contraseña. **Mejora:** doble factor.

## Ejemplo (5 párrafos)
En un hotel trabajan recepción, limpieza, mantenimiento y dirección. No todos necesitan ver los datos de los huéspedes, y cuando algo falla conviene saber quién hizo qué.

En mi ERP cada persona entra con su cuenta y su rol. Limpieza ve qué habitaciones preparar, mantenimiento ve las averías. Se puede avisar de una avería en una habitación o en una zona común, buscando qué se ha roto, y una avería urgente bloquea la habitación hasta que se resuelve.

Los permisos se comprueban en el servidor, no solo escondiendo botones. Las contraseñas se guardan cifradas, tras cinco intentos fallidos el acceso se bloquea y las acciones importantes quedan registradas.

En las pruebas, cada rol accede solo a lo suyo y el bloqueo funciona. Las pruebas sacaron un fallo, se creaban sesiones a visitantes sin identificar, y se corrigió.

Para usarlo de verdad faltaría cifrar la conexión con HTTPS y añadir doble factor. ¡Gracias por leer!
