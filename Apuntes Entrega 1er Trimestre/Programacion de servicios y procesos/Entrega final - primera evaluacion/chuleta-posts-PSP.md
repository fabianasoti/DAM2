# Chuleta de posts: Programación de servicios y procesos

4 posts: fotos, hormiguero, reparto de cálculo y chat con IA local. Para cada uno: guion del vídeo, qué debe tener el texto, frases sueltas, cifras, limitación y un post.

**Texto:** el profe permite usar IA para los párrafos del post. Abajo, en cada proyecto, está el post listo para copiar.

## Qué pide la rúbrica en todos (4 a 6 párrafos)
| Párrafo | Cuántos | Debe tener |
|---|---|---|
| Introducción | 1 | Una necesidad humana, quién la tiene y qué le cuesta. Sin empezar por tecnologías. |
| Para qué sirve | 1-2 | A quién ayuda, qué mejora, un ejemplo de uso y una cifra comprobable. |
| Técnica | 1-2 | Dos decisiones con su porqué y su coste, cómo lo verificaste y dónde se ejecuta. |
| Cierre | 1 | Volver al problema, qué falta, qué mejorarías y dar las gracias. |

---

# 1. Procesador de fotos

**En una frase:** aplica un filtro a un lote de fotos sin que la página se congele. **Para quién:** quien prepara catálogos o álbumes.

## Vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Página vacía | Si una web procesa muchas fotos en un solo hilo, se congela. |
| 0:20-0:50 | Elegir las 21 fotos, sepia, "Aplicar" | La barra avanza y el reloj no se para. |
| 0:50-1:20 | Ratón sobre una foto y descargar una | Original frente a filtrada. |
| 1:20-1:50 | "Medir 1, 2, 4 y 8 workers" | Cada worker coge la siguiente foto. |
| 1:50-2:30 | Terminal `~/filtro sepia 100 fotos` | La misma tarea en C++; no escala 8 veces. |

## Frases sueltas
- **Intro:** muchas fotos · la página se queda congelada · no sabes si ha terminado
- **Para qué sirve:** un filtro a todas a la vez · barra de progreso · reloj que sigue · descargar
- **Técnica:** workers · cola de fotos · cada uno coge la siguiente · esperar a todos · C++ con OpenMP como comparación
- **Cierre:** 4 núcleos físicos · dividir cada foto en franjas

**Cifras:** web, 11 660 ms con 1 worker y 3 461 ms con 8 (tu medición) · C++, de 2,2 a 2,8 veces más rápido con 8 hilos.
**Limitación:** con 8 workers no va 8 veces más rápido. **Mejora:** dividir cada foto en franjas.

## Post para LinkedIn
**¿Y si pudieras ponerle el mismo filtro a todas tus fotos de golpe, sin quedarte mirando la pantalla con la duda de si se ha colgado?** Piensa en un álbum sorpresa para alguien de tu familia, con todas las fotos con el mismo aire antiguo. Ir una por una es eterno.

Por eso he desarrollado una aplicación web que procesa muchas imágenes a la vez. Eliges las fotos y el filtro, como sepia o blanco y negro, una barra te dice cuántas van y al terminar puedes descargarlas.

La parte más interesante ha sido trabajar con **Web Workers**, que permiten hacer tareas en segundo plano dentro del navegador, sin bloquear la pantalla. En vez de repartir las fotos a partes iguales desde el principio, las puse en una cola y cada worker coge la siguiente cuando acaba la suya, así ninguno se queda parado si una foto tarda más. También hice la misma tarea en C++ con OpenMP para compararlas. Me basé en lo que hemos visto en clase, y la IA ha sido una excelente herramienta de apoyo.

Lo que más me gustó fue comprobarlo: con 21 fotos, repitiendo el filtro 200 veces en cada una para que hubiera trabajo de verdad, pasé de **11,7 segundos con un worker a 3,5 con ocho**. En C++, ocho hilos fueron entre 2,2 y 2,8 veces más rápidos que uno.

Eso sí, ocho workers no significan ir ocho veces más rápido, porque mi ordenador tiene cuatro núcleos físicos. Lo siguiente será partir cada foto en franjas, para que quien prepara ese álbum espere todavía menos. ¡Gracias por leerme!

---

# 2. Hormiguero

**En una frase:** hormigas que muestran por qué una página se frena y cómo ayudan los workers. **Para quién:** quien está aprendiendo programación web.

## Vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Hormigas moviéndose | Por qué se congela una web: lo explico con hormigas. |
| 0:20-0:50 | Subir la carga con 0 workers | Un solo hilo calcula y dibuja; todo se frena. |
| 0:50-1:20 | Poner 4 y 8 workers | El cálculo se reparte y vuelve a ir fluido. |
| 1:20-1:50 | Carga 0 con workers | Con poco trabajo no ayudan: copiar datos cuesta. |
| 1:50-2:30 | Botón "Medir" y la tabla | Resultados y límite de núcleos. |

## Frases sueltas
- **Intro:** una web que se queda pensando · el botón no responde
- **Para qué sirve:** verlo sin leer código · mover controles · cuantas más cuentas, más lentas
- **Técnica:** un solo hilo · workers que se comunican por mensajes · mismo cálculo con y sin workers · esperar a todos
- **Cierre:** no siempre compensa repartir · memoria compartida

**Cifras:** 1000 hormigas con carga 5000, en tu navegador: **de 7 a 18 FPS** con 8 workers · el cálculo baja de 139 a 49 ms · con carga 0, los workers empeoran (medido aparte con Node: 0,06 frente a 0,36 ms).
**Limitación:** el dibujo sigue en el hilo principal. **Mejora:** memoria compartida para no copiar datos.
**Para grabar:** pon 1000 hormigas y carga 5000, como en tu medición.

## Post para LinkedIn
**¿Te ha pasado que pulsas un botón en una página y no ocurre nada, como si se hubiera quedado pensando?** Es desesperante para quien la usa, y cuando estás aprendiendo a programar cuesta mucho entender por qué pasa si solo lo lees en teoría.

Para verlo con mis propios ojos he desarrollado un hormiguero en el navegador. Cada hormiga tiene que calcular su camino antes de dar un paso, y con tres controles decides cuántas hay, cuánto tienen que pensar y cuántos ayudantes reparten el trabajo. Subes la carga y las pobres se atascan; repartes y vuelven a moverse.

La clave está en que la página usa el mismo hilo para calcular y para dibujar. Con **Web Workers** saco el cálculo a hilos aparte. Cada uno se queda con su grupo de hormigas y solo devuelve las posiciones, en lugar de recibirlas todas en cada paso, para copiar menos datos. Además, el cálculo es el mismo con y sin workers, para que la comparación sea justa. Partí de lo que hemos visto en clase, y la IA me ha venido genial como apoyo.

Lo medí en mi navegador, con 1000 hormigas y mucha carga: pasó de **7 fotogramas por segundo sin workers a casi 18 con ocho**. Lo curioso es que sin carga ocurre al revés y los workers estorban, porque enviar datos de un lado a otro también cuesta.

Me llevo que repartir no siempre compensa. El dibujo sigue haciéndolo un solo hilo, y me gustaría probar memoria compartida para copiar todavía menos y que esa sensación de página atascada aparezca más tarde. ¡Gracias por leerme!

---

# 3. Reparto de cálculo

**En una frase:** varios ordenadores calculan entre todos las ventas de una cadena de papelerías. **Para quién:** un negocio o aula con muchos datos y varios equipos.

## Cómo explicarlo
La dueña de cinco papelerías quiere saber cuánto ingresó cada una. Como repartir exámenes para corregir: montones, cada compañero coge uno y al final se suma.

## Vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Maestro | Como corregir exámenes entre varios. |
| 0:20-0:40 | 2 o 3 ventanas de esclavo | Cada navegador es un ayudante. |
| 0:40-1:00 | "Preparar trabajo" | Los paquetes van a las mesas; candado al cogerlos. |
| 1:00-1:20 | Cerrar un esclavo | Mesa en rojo; a los 30 s otro coge su paquete. |
| 1:20-2:00 | Barras y "Comprobado" | La suma coincide con la del archivo. |
| 2:00-2:30 | `php/trabajo.php` | `flock`: nadie coge el mismo paquete. |

Carga 30 000 000, ventanas visibles y "Reiniciar" antes de grabar.

## Frases sueltas
- **Intro:** muchas ventas · un solo ordenador ocupado
- **Para qué sirve:** ingresos por tienda · producto más vendido · se ve quién tiene cada paquete
- **Técnica:** maestro y esclavos · cola en un archivo · candado `flock` · reasignar a los 30 s · céntimos enteros
- **Cierre:** un solo servidor · sin contraseña · base de datos

**Cifras:** 16 esclavos y 480 paquetes sin ninguno repetido · de 74 s con 1 esclavo a 31 s con 8.
**Limitación:** sin contraseña y con un solo servidor; la carga es artificial. **Mejora:** base de datos e identificar a los esclavos.

## Post para LinkedIn
**¿Y si en vez de que un solo ordenador haga todas las cuentas, las repartimos entre varios?** Imagina que tienes cinco papelerías y quieres saber cuánto ha ingresado cada una este mes. Cuando las ventas se acumulan, un equipo puede quedarse ocupado un buen rato mientras los de al lado no hacen nada.

He desarrollado una aplicación web que lo reparte como cuando se corrigen exámenes entre varios. Un ordenador prepara montoncitos de ventas y los demás van cogiendo uno, lo calculan y lo devuelven. Al final se ven los ingresos de cada tienda y el producto más vendido, y en pantalla se sigue cada paquete hasta que se termina.

Lo delicado era que dos no cogieran el mismo. Guardo la cola en un archivo del servidor, con PHP, y un **candado** solo deja pasar a uno cada vez; elegí esto en lugar de una base de datos porque lo hemos visto en clase y para un aula es suficiente. Si alguien cierra su ventana a medias, a los 30 segundos su paquete pasa a otro. Y el dinero va en céntimos, para que las sumas salgan exactas. La IA ha sido, además, una excelente herramienta de apoyo.

Lo probé con ayudantes simulados: con 16 a la vez y 480 paquetes **no se repitió ninguno** y el total coincidió con el del archivo. Con 60 paquetes, pasar de uno a ocho ayudantes bajó el tiempo de 74 a 31 segundos. Eso sí, añadí carga artificial, porque las ventas de ejemplo se suman en un suspiro.

Todavía no tiene contraseñas y depende de un único servidor. Lo siguiente sería usar una base de datos e identificar a quien participa, para que la dueña de esas papelerías pueda fiarse de las cifras también fuera del aula. ¡Gracias por leerme!

---

# 4. Chat con IA local

**En una frase:** un chat cuyas respuestas calcula una IA en la propia red. **Para quién:** un aula u oficina que no quiere enviar sus preguntas fuera.

## Vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Pantalla de entrada | Usar IA sin que las preguntas salgan de la red. |
| 0:20-0:40 | Clave mala y luego la buena | Se entra con la clave del aula. |
| 0:40-1:30 | Pregunta y respuesta | Responde Ollama en este equipo; se ve el tiempo. |
| 1:30-2:00 | Segunda IA o segunda ventana | El servidor reparte las preguntas. |
| 2:00-2:30 | Parar la IA y preguntar | Avisa si no hay IA. Límites. |

Haz una pregunta de calentamiento antes de grabar y comprueba que el puerto 8765 está libre.

## Frases sueltas
- **Intro:** preguntas internas · no quiero enviarlas a un servicio externo
- **Para qué sirve:** chat web · aviso de IAs conectadas · quién respondió y cuánto tardó
- **Técnica:** WebSocket · servidor que reparte · IAs como programas aparte · Ollama · clave por rol · límites
- **Cierre:** sin cifrado ni historial · `wss` y cuentas

**Cifras:** con `gemma3:4b`, respuestas de 2 a 9,5 s (3 preguntas) · 15 pruebas del servidor.
**Limitación:** la conexión no va cifrada. **Mejora:** `wss` y una cuenta por usuario.

## Post para LinkedIn
**¿Preguntarías a una IA de internet por los datos de un cliente o por un problema interno del trabajo?** A mí me daría reparo. Muchas veces necesitamos ayuda, pero hay información que no queremos que salga de casa.

Por eso he desarrollado un chat de aula en el que contesta una IA que funciona en un ordenador de la misma red. Entras con tu nombre y una clave, haces tu pregunta y ves qué IA te ha respondido y cuánto ha tardado. Las preguntas no van a ningún servicio externo y el chat no las guarda.

Elegí **WebSocket** porque mantiene la conexión abierta y la respuesta llega en cuanto está lista, sin que la página tenga que preguntar una y otra vez. Las IAs son programas aparte que usan Ollama, así que se pueden sumar más, y el servidor manda cada pregunta a la que tenga menos trabajo. También hay claves distintas para personas y para IAs, y límites para que nadie lo sature. Me basé en lo que hemos visto en clase, y la IA ha sido una excelente herramienta de apoyo (sí, IA para montar un chat de IA).

El servidor pasó **15 pruebas**, como claves incorrectas o una IA que se cae con una pregunta a medias. Con el modelo real, en tres preguntas cortas, tardó entre 2 y 10 segundos en mi equipo, que no tiene tarjeta gráfica dedicada.

Aún no cifra la conexión, así que no metería datos delicados de verdad hasta resolverlo. Lo siguiente es cifrarla y dar una cuenta a cada persona. ¡Gracias por leerme!
