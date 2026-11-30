# 1 de 8: Procesador de fotos

## Acceso
**Usuario y contraseña:** no tiene.

**Tener iniciado:** Apache.

```bash
sudo service apache2 start
```

**URL:**

```
http://localhost/Github/DAM2/DAM2/003-Programaci%C3%B3n%20de%20servicios%20y%20procesos/Entrega%20final%20-%20primera%20evaluacion/01-procesador-fotos/proyecto/
```

**Terminal para la parte de C++** (compílalo antes de grabar):

```bash
cd /var/www/html/Github/DAM2/DAM2/003*/Entrega*/01-procesador-fotos/proyecto
```

```bash
g++ -O2 -fopenmp cpp/filtro.cpp -o ~/filtro $(pkg-config --cflags --libs opencv4)
```

Y este es el que enseñas en el vídeo:

```bash
~/filtro sepia 100 fotos
```

## Antes de grabar
- Ten a mano la carpeta `fotos/` para elegir las 21.
- Pon **200** en "Repeticiones por foto" (por defecto sale 1 y no se ve el progreso).
- Deja la pestaña a la vista y cierra las demás.
- Ensaya una vez el botón de medir.

## Guion de vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Página vacía | Si una web procesa muchas fotos en un solo hilo, se congela. |
| 0:20-0:50 | Elegir las 21 fotos, sepia, "Aplicar" | La barra avanza y el reloj no se para. |
| 0:50-1:20 | Ratón sobre una foto y descargar una | Original frente a filtrada. |
| 1:20-1:50 | "Medir 1, 2, 4 y 8 workers" | Cada worker coge la siguiente foto. |
| 1:50-2:30 | Terminal: `~/filtro sepia 100 fotos` | La misma tarea en C++; con 8 hilos no va 8 veces más rápido. |

**Si algo falla**
- Los workers no arrancan: abre desde `http://localhost`, no el archivo directamente.
- La tabla sale muy pareja: sube las repeticiones.
- El C++ no compila: enseña `preparacion/mediciones/salida-cpp.txt`.

## Texto de la publicación

**¿Y si pudieras ponerle el mismo filtro a todas tus fotos de golpe, sin quedarte mirando la pantalla con la duda de si se ha colgado?** Piensa en un álbum sorpresa para alguien de tu familia, con todas las fotos con el mismo aire antiguo. Ir una por una es eterno.

Por eso he desarrollado una aplicación web que procesa muchas imágenes a la vez. Eliges las fotos y el filtro, como sepia o blanco y negro, una barra te dice cuántas van y al terminar puedes descargarlas.

La parte más interesante ha sido trabajar con **Web Workers**, que permiten hacer tareas en segundo plano dentro del navegador, sin bloquear la pantalla. En vez de repartir las fotos a partes iguales desde el principio, las puse en una cola y cada worker coge la siguiente cuando acaba la suya, así ninguno se queda parado si una foto tarda más. También hice la misma tarea en C++ con OpenMP para compararlas. Me basé en lo que hemos visto en clase, y la IA ha sido una excelente herramienta de apoyo.

Lo que más me gustó fue comprobarlo: con 21 fotos, repitiendo el filtro 200 veces en cada una para que hubiera trabajo de verdad, pasé de **11,7 segundos con un worker a 3,5 con ocho**. En C++, ocho hilos fueron entre 2,2 y 2,8 veces más rápidos que uno.

Eso sí, ocho workers no significan ir ocho veces más rápido, porque mi ordenador tiene cuatro núcleos físicos. Lo siguiente será partir cada foto en franjas, para que quien prepara ese álbum espere todavía menos. ¡Gracias por leerme!
