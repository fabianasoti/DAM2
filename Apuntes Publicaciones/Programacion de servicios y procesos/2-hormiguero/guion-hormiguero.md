# Guion de vídeo: Hormiguero (2 min 30 s)

## Antes de grabar
- Apache en marcha y abrir: `http://localhost/Github/DAM2/DAM2/003-Programaci%C3%B3n%20de%20servicios%20y%20procesos/Entrega%20final%20-%20primera%20evaluacion/02-hormiguero/proyecto/`
- Pestaña a la vista y a pantalla completa; cerrar otras pestañas pesadas.
- Haz un ensayo antes: con 3000 hormigas y carga alta debes ver que los FPS caen. Si no cae, sube la carga.
- Deja los controles en 1000 hormigas, carga 1000, 0 workers.

## Guion
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Hormigas moviéndose | Por qué se congela una web: lo explico con hormigas. |
| 0:20-0:50 | Subir la carga con 0 workers | Un solo hilo calcula y dibuja; todo se frena. |
| 0:50-1:20 | Poner 4 y 8 workers | El cálculo se reparte y vuelve a ir fluido. |
| 1:20-1:50 | Carga 0 con workers | Con poco trabajo no ayudan: copiar datos cuesta. |
| 1:50-2:30 | Botón "Medir" y la tabla | Resultados y límite de núcleos. |

**Para grabar:** pon 1000 hormigas y carga 5000, como en tu medición.

## Si algo falla
- Los workers no arrancan: abrir por `http://localhost`, no por archivo.
- Los FPS no cambian: subir hormigas y carga.
- El botón Medir falla o tarda: enseñar `mediciones/salida-node.txt`.
- Referencia de tu medición (1000 hormigas, carga 5000): 7,1 FPS sin workers y 17,7 con 8. Para el vídeo usa esos valores de controles.
