# Matilda · Kit de concentración

Para organizar proyectos, trabajos, tareas y estudios: tareas en kanban con buscador y filtros, agenda, métodos de concentración explicados, biblioteca de libretas, pizarra de inicio personalizable, botón para añadir tareas desde cualquier pantalla, rachas, logros y tiempo dedicado a cada tarea y área. Sin servidor de datos: todo se guarda en el navegador.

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

## La pizarra
«Hoy» es una pizarra libre: las piezas (metas, tareas, frases, atajos, rachas y logros) y las pegatinas se dejan donde se quiera, por capas (delante o detrás). Al agrandar una pieza, las que taparía bajan, y la mesa crece con lo que tiene. Mientras no se mueva nada, las piezas se ordenan solas; «Ordenar» vuelve a ese estado.

Al decorar hay una barra con deshacer y rehacer (Ctrl+Z, Ctrl+Y o Ctrl+Mayús+Z), capas, duplicar, quitar y ordenar. Deshacer afecta solo a la mesa, no a tareas ni apuntes, y se olvida al recargar. Las pegatinas pueden ser pixel art o imágenes propias (PNG, JPG o WebP), reducidas a 240 px y guardadas en el navegador. En pantallas estrechas las piezas se apilan.

## Mejoras futuras
- Aplicación para móvil.

## Limitaciones
El espacio del navegador es limitado (unos 5 MB), así que no caben muchas imágenes propias. La racha de entrada es por navegador (no hay cuentas ni contraseña), los datos no se sincronizan entre equipos y el temporizador no sobrevive a recargar la página.
