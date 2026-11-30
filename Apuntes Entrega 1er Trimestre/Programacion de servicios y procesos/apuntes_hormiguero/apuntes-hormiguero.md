# 2 de 8: Hormiguero

## Acceso
**Usuario y contraseña:** no tiene.

**Tener iniciado:** Apache. No hace falta compilar nada.

```bash
sudo service apache2 start
```

**URL:**

```
http://localhost/Github/DAM2/DAM2/003-Programaci%C3%B3n%20de%20servicios%20y%20procesos/Entrega%20final%20-%20primera%20evaluacion/02-hormiguero/proyecto/
```

## Antes de grabar
- Pestaña a la vista y a pantalla completa, sin otras pestañas pesadas.
- Controles al empezar: **1000 hormigas, carga 5000, 0 workers**.
- Haz un ensayo: al subir la carga tienen que bajar los FPS.

## Guion de vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Hormigas moviéndose | Por qué se congela una web: lo explico con hormigas. |
| 0:20-0:50 | Subir la carga con 0 workers | Un solo hilo calcula y dibuja; todo se frena. |
| 0:50-1:20 | Poner 4 y luego 8 workers | El cálculo se reparte y vuelve a ir fluido. |
| 1:20-1:50 | Carga 0 con workers | Con poco trabajo no ayudan: copiar datos cuesta. |
| 1:50-2:30 | Volver a carga 5000, "Medir 0, 1, 2, 4 y 8 workers" y la tabla | Resultados y límite de núcleos. |

**Si algo falla**
- Los workers no arrancan: abre por `http://localhost`, no el archivo directamente.
- Los FPS no cambian: sube las hormigas y la carga.
- "Medir" falla o tarda: enseña `preparacion/mediciones/salida-node.txt`.
- Tu medición anterior: 7,1 FPS sin workers y 17,7 con 8.

## Texto de la publicación

**¿Te ha pasado que pulsas un botón en una página y no ocurre nada, como si se hubiera quedado pensando?** Es desesperante para quien la usa, y cuando estás aprendiendo a programar cuesta mucho entender por qué pasa si solo lo lees en teoría.

Para verlo con mis propios ojos he desarrollado un hormiguero en el navegador. Cada hormiga tiene que calcular su camino antes de dar un paso, y con tres controles decides cuántas hay, cuánto tienen que pensar y cuántos ayudantes reparten el trabajo. Subes la carga y las pobres se atascan; repartes y vuelven a moverse.

La clave está en que la página usa el mismo hilo para calcular y para dibujar. Con **Web Workers** saco el cálculo a hilos aparte. Cada uno se queda con su grupo de hormigas y solo devuelve las posiciones, en lugar de recibirlas todas en cada paso, para copiar menos datos. Además, el cálculo es el mismo con y sin workers, para que la comparación sea justa. Partí de lo que hemos visto en clase, y la IA me ha venido genial como apoyo.

Lo medí en mi navegador, con 1000 hormigas y mucha carga: pasó de **7 fotogramas por segundo sin workers a casi 18 con ocho**. Lo curioso es que sin carga ocurre al revés y los workers estorban, porque enviar datos de un lado a otro también cuesta.

Me llevo que repartir no siempre compensa. El dibujo sigue haciéndolo un solo hilo, y me gustaría probar memoria compartida para copiar todavía menos y que esa sensación de página atascada aparezca más tarde. ¡Gracias por leerme!
