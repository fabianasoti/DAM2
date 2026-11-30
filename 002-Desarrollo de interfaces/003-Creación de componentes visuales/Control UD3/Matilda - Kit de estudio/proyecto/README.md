# Matilda · Kit de concentración

Para organizar proyectos, trabajos, tareas y estudios: tareas en kanban con buscador y filtros, agenda, métodos de concentración explicados, biblioteca de libretas, botón para añadir tareas desde cualquier pantalla, rachas, logros y tiempo dedicado a cada tarea y área. Sin servidor de datos: todo se guarda en el navegador.

## Ejecutar
```bash
php -S localhost:8000
```
- `index.html`: la aplicación
- `laboratorio.html`: probar cada componente cambiando sus propiedades
- `pruebas.html`: pruebas unitarias

## Componentes
En `componentes/`, con su propia documentación y `package.json`: `<mt-temporizador>`, `<mt-anillo>`, `<mt-racha>`, `<mt-insignia>` y `<mt-kanban>`. Se empaquetan con:
```bash
cd componentes && npm pack --pack-destination ../../paquete
```

## Herramientas para diseñar y probar componentes
| Herramienta | Para qué | ¿Usada aquí? |
|---|---|---|
| Laboratorio propio | ver un componente, cambiar atributos y ver sus eventos | sí |
| DevTools del navegador | inspeccionar el Shadow DOM y depurar | sí |
| Página de pruebas propia | pruebas unitarias sin instalar nada | sí |
| Node + jsdom | ejecutar las mismas pruebas desde la terminal | sí |
| Storybook | catálogo de componentes en proyectos grandes | no, añade dependencias |
| npm | empaquetar y distribuir | sí |

## Mejoras futuras
- Convertir el inicio en una pizarra: pegatinas, frases propias, elementos que se añaden y quitan como widgets y atajos rápidos.
- Aplicación para móvil.

## Limitaciones
La pantalla «Hoy» todavía no se puede componer a gusto. La racha de entrada es por navegador (no hay cuentas ni contraseña), los datos no se sincronizan entre equipos y el temporizador no sobrevive a recargar la página.
