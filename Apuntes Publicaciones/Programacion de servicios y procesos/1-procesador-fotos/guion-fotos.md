# Guion de vídeo: Procesador de fotos (2 min 30 s)

## Antes de grabar
- Apache en marcha y la URL: `http://localhost/Github/DAM2/DAM2/003-Programaci%C3%B3n%20de%20servicios%20y%20procesos/Entrega%20final%20-%20primera%20evaluacion/01-procesador-fotos/proyecto/`
- Ten a mano la carpeta `fotos/` para elegir las 21. Repeticiones: pon un valor con el que se vea el progreso (por ejemplo, 200).
- Terminal (en `proyecto/`) con el C++ ya compilado fuera de `proyecto/` para enseñar `~/filtro sepia 100 fotos`.
- Pestaña a la vista y otras cerradas. Ensaya la tabla de "Medir" antes.

## Guion
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Página vacía | Filtrar muchas fotos congela la página. |
| 0:20-0:50 | Elegir las 21 fotos, sepia, "Aplicar" | La barra avanza y el reloj no se para. |
| 0:50-1:20 | Ratón sobre una foto y descargar una | Original frente a filtrada. |
| 1:20-1:50 | "Medir 1, 2, 4 y 8 workers" | Cada worker coge la siguiente foto. |
| 1:50-2:30 | Terminal `~/filtro sepia 100 fotos` | La misma tarea en C++; no escala 8 veces. |

## Si algo falla
- Los workers no arrancan: abre desde `http://localhost` (la página lo avisa).
- La tabla sale muy pareja: sube las repeticiones.
- La compilación del C++ falla: enseña `mediciones/salida-cpp.txt`.
- Anota los tiempos que veas por si los quieres en el texto.
