# Resultados de aprendizaje · RA 3: crea componentes visuales

**Proyecto:** Matilda, kit de estudio (`Matilda - Kit de estudio/proyecto`)

**a) Herramientas para diseñar y probar componentes.** Comparadas en el `README.md`; he usado un laboratorio propio, DevTools, una página de pruebas, Node con jsdom y npm.

**b) Componentes con métodos, propiedades y valores por defecto.** Cinco Web Components (temporizador, anillo, racha, insignia y kanban) que funcionan sin configurar nada y validan lo que reciben.

**c) Eventos y acciones.** Cada componente lanza sus eventos (`mt-fase`, `mt-completada`, `mt-dia`...) y `js/005-principal.js` les asocia la acción: guardar, avisar o actualizar logros.

**d) Pruebas unitarias.** 35 pruebas en `pruebas.html`, sobre la lógica, los componentes y los datos.

**e) Documentación.** `componentes/README.md` con atributos, valores por defecto, propiedades, métodos y eventos.

**f) Empaquetado.** `componentes/package.json` y `paquete/matilda-componentes-1.1.0.tgz`, generado con `npm pack`.

**g) Aplicación con los componentes.** Matilda: tareas, agenda, temporizador, apuntes, logros y registro de tiempo.
