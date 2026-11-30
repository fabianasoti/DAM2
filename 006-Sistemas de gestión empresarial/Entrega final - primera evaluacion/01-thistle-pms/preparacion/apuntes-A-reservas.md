# Aspecto A: Reservas, disponibilidad y cambio de habitación

## 1. Resumen en 3 líneas
Recepción busca habitaciones libres con el precio de cada noche según la temporada, reserva, y controla el recorrido confirmada → check-in → check-out. Ahora además puede **arrastrar para cambiar de habitación o de fechas** (en el calendario) o de habitación (en el plano), o hacerlo con el formulario "Modificar". Antes de guardar, una ventana enseña las dos tarifas (mantener o recalcular) y recepción elige; la pantalla se actualiza sin volver arriba.

## 2. Mapa de archivos y recorrido
`js/006-tablero.js` (calendario y arrastrar) y `js/005-reservas.js` (nueva reserva, detalle, modificar, confirmación) → `api/005-reservas.php` (validar, bloquear, guardar) → `data/001-schema.sql` (restricciones y disparadores) → `data/003-thistle.db`. Precio: `calcular_importe()` en `api/001-comun.php`.

## 3. Fragmentos clave
**A1. `data/001-schema.sql` líneas 124-150:** dos disparadores impiden guardar o mover una reserva sobre otra activa de la misma habitación. Concepto: integridad en la propia base de datos.

**A2. `api/005-reservas.php` líneas 244-281 (`crear`):** transacción `BEGIN IMMEDIATE`, comprobaciones, importe y guardado. Concepto: transacción y concurrencia.

**A3. `api/005-reservas.php` líneas 59-104 (`revisar_cambio`):** junta los datos actuales con los pedidos y comprueba todas las reglas de un cambio (estado, fechas, capacidad, avería, solape). La usan la simulación y la modificación. Concepto: una sola función de reglas de negocio.

**A4. `api/005-reservas.php` líneas 132-166 (`modificar`):** dentro de una transacción aplica el cambio con la tarifa elegida (mantener o recalcular); si el huésped ya está dentro, la habitación antigua queda sucia con su parte de limpieza y la nueva ocupada. Concepto: consistencia entre tablas y auditoría.

**A5. `js/006-tablero.js` líneas 190-232:** la reserva es `draggable`; `ondragstart` recuerda cuál se arrastra y desde qué día; la fila la acepta (`ondragover`) y al soltar (`ondrop`) pide el cambio. Concepto: eventos de arrastrar y soltar.

**A6. `js/005-reservas.js` líneas 241-277 (`pedirCambio`):** pide al servidor una simulación y muestra la ventana con habitación y fechas de antes y de ahora y las dos tarifas con su precio: cancelar, mantener o recalcular.

**A7. `js/006-tablero.js` líneas 106-160:** `diaBajoRaton` averigua sobre qué columna está el ratón comparando su posición horizontal con las cabeceras; `soltarEnCalendario` resta el día de origen y desplaza entrada y salida lo mismo; `arrastreEnPlano` permite soltar una habitación ocupada solo sobre una disponible. Concepto: posición del ratón y cálculo de fechas.

**A8. `js/009-principal.js` (`actualizarVista`):** guarda cuánto se había bajado, vuelve a dibujar y lo restaura. Concepto: actualizar en segundo plano.

## 4. Conceptos de la unidad aplicados
Modelo de datos con restricciones y disparadores; transacciones; reglas de negocio de un ERP (disponibilidad, tarifas, estados); validación en el servidor; interfaz de arrastrar y soltar; auditoría de operaciones.

## 5. Decisiones técnicas
- **Doble validación (PHP y disparador):** PHP da el mensaje claro y el disparador protege aunque falle PHP.
- **Simular antes de cambiar:** la confirmación enseña el precio real sin guardar nada. Coste: dos peticiones.
- **Recepción decide la tarifa** al cambiar habitación o fechas (mantener o recalcular), viendo los dos importes. Si coinciden, solo se confirma. Coste: se puede mantener el precio aunque cambien las noches, y queda registrado en la auditoría.
- **Arrastrar desplaza la estancia entera** (mismas noches); para alargar o acortar está "Modificar".
- **En el plano solo se mueve a quien ya está dentro** y solo a una habitación disponible.
- **Con el huésped dentro**, la habitación nueva tiene que estar disponible en ese momento.
- **No se modifican reservas con check-out o canceladas:** las primeras ya tienen factura.
- **Arrastrar y también formulario:** quien no pueda arrastrar (pantalla táctil, teclado) usa "Modificar".

## 6. Ejecución y datos
Desde `proyecto/`: `php -S localhost:8000` → `http://localhost:8000/001-login.html`. Entra como `sergio.molina@cardomarino.example` (contraseña `Thistle2026!`) → Recepción → Tablero. Respuestas de error: 400 dato incorrecto, 404 no existe, 409 conflicto.

## 7. Verificación (real, en `preparacion/pruebas/`)
- 109 comprobaciones base: validaciones, solapes, importe contrastado aparte, **12 reservas simultáneas de la misma habitación: 1 aceptada y 11 rechazadas**.
- Ampliaciones (53): cambio de habitación y de fechas, manteniendo y recalculando precio; rechazo por capacidad, fechas ocupadas o avería; con check-in, la antigua queda sucia y la nueva ocupada; fechas, huéspedes y canal; **dos cambios simultáneos a la misma habitación: solo uno**.
- Interfaz simulada (47): arrastrar entre habitaciones, entre fechas y en el plano; las dos tarifas con su precio; cancelar no cambia nada; con check-in no se mueve la entrada; la página se queda donde estaba. **No es un navegador real y las posiciones del ratón se simulan: el arrastre lo tienes que probar tú.**
- Con 4917 reservas, 50 comprobaciones de solape: **0,54 ms con índice y 36,16 ms sin él**. `disponibles` responde en 1,7 ms.
- Fallo real corregido al construir la base: el instalador generaba 0 reservas por `"+-365 day"` (ahora `DateTime::modify`).

## 8. Limitaciones y mejora
El arrastre no funciona con el dedo en pantallas táctiles; solo llega a los 14 días visibles y no alarga estancias; no hay pagos ni tarifas por canal. Mejora: estirar la barra para alargar la estancia.

## 9. Chuleta de defensa
1. **¿Cómo evitas dos reservas en la misma habitación?** Validación en PHP dentro de una transacción y disparador en la base de datos.
2. **¿Qué pasa al soltar una reserva en otra fila?** Se simula el cambio, se enseña el precio y solo se guarda si se confirma.
3. **¿Y si el huésped ya está dentro?** La habitación nueva debe estar disponible; la antigua queda sucia con parte de limpieza.
4. **¿Quién decide el precio?** Recepción: ve los dos importes y elige mantener o recalcular.

## 10. Glosario
- **Solape:** dos estancias que comparten alguna noche.
- **Transacción:** cambios que se guardan todos o ninguno.
- **Disparador:** regla que ejecuta sola la base de datos.
- **Drag and drop:** arrastrar y soltar.
- **Simulación:** calcular el resultado sin guardarlo.
- **Check-in / check-out:** entrada y salida del huésped.

## 11. Piezas para el post
- **Intro:** reservar dos veces; un huésped que pide cambiar de habitación (hipótesis).
- **Para qué sirve:** disponibilidad con precio; arrastrar para cambiar habitación o fechas; elegir tarifa antes de confirmar; limpieza automática.
- **Técnica:** transacción y disparador; simular y confirmar; una sola función de reglas.
- **Verificación:** 12 reservas a la vez, 1 aceptada; dos cambios a la vez, 1; índice de 36 a 0,54 ms.
- **Cierre:** no alarga estancias arrastrando; pantallas táctiles.

## 12. EJEMPLO PARA ADAPTAR (post de 5 párrafos)
En un hotel pequeño, reservar dos veces la misma habitación se descubre con el huésped en la puerta. Y cuando alguien pide cambiar de habitación, rehacer la reserva a mano es una fuente de errores.

En mi ERP hotelero, recepción ve solo las habitaciones libres con el precio de cada noche según la temporada. Para cambiar de habitación o de fechas basta arrastrar la reserva en el calendario: la pantalla enseña las dos tarifas, mantener o recalcular, y recepción elige antes de confirmar.

Antes de guardar, el servidor comprueba capacidad, fechas y estado dentro de una transacción, y la base de datos tiene un disparador que impide dos reservas que se pisen. Si el huésped ya está dentro, la habitación que deja queda marcada para limpiar.

En las pruebas, de doce reservas simultáneas de la misma habitación se aceptó una, y de dos cambios a la vez a una misma habitación, solo uno.

Todavía no se puede alargar una estancia arrastrando ni usar el arrastre con el dedo. Serían las siguientes mejoras. ¡Gracias por leer!
