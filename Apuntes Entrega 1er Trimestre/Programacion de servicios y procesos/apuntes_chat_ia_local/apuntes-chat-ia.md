# 4 de 8: Chat con IA local

## Acceso
**Entrar al chat:** cualquier nombre y la clave del aula `aula-lila-2026`. (La clave de las IAs, `ia-lila-2026`, la usa el programa solo.)

**Tener iniciado:** Apache, Ollama (modelo `gemma3:4b`, ya descargado), el servidor y la IA.

```bash
sudo service apache2 start
```

Comprueba Ollama; si no responde, arráncalo con `ollama serve` en otra terminal:

```bash
ollama list
```

**Terminal 1, el servidor:**

```bash
cd /var/www/html/Github/DAM2/DAM2/003*/Entrega*/04-chat-ia-local/proyecto
```

```bash
python3 servidor.py
```

**Terminal 2, la IA:**

```bash
cd /var/www/html/Github/DAM2/DAM2/003*/Entrega*/04-chat-ia-local/proyecto
```

```bash
python3 ia.py
```

**URL:**

```
http://localhost/Github/DAM2/DAM2/003-Programaci%C3%B3n%20de%20servicios%20y%20procesos/Entrega%20final%20-%20primera%20evaluacion/04-chat-ia-local/proyecto/
```

## Antes de grabar
- Dos ventanas del navegador (dos usuarios).
- Haz una pregunta de calentamiento: la primera respuesta es la más lenta.
- Ensaya las preguntas: tardaron entre 2 y 9,5 s.

## Guion de vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Pantalla de entrada | Usar IA sin que las preguntas salgan de la red. |
| 0:20-0:40 | Clave mala y luego la buena | Se entra con la clave del aula. |
| 0:40-1:30 | Pregunta y respuesta | Responde Ollama en este equipo; se ve el tiempo. |
| 1:30-2:00 | Segunda IA o segunda ventana | El servidor reparte las preguntas. |
| 2:00-2:30 | Parar la IA (Ctrl+C) y preguntar | Avisa si no hay IA. Límites. |

**Si algo falla**
- Ollama no responde: `python3 ia.py --simulada` y **dilo en el vídeo** ("modo simulado").
- No conecta: comprueba que `servidor.py` sigue activo y que nada más usa el puerto 8765.
- Tarda demasiado: pregunta corta.
- Como evidencia: `preparacion/pruebas/salida-pruebas.txt`.

## Texto de la publicación

**¿Preguntarías a una IA de internet por los datos de un cliente o por un problema interno del trabajo?** A mí me daría reparo. Muchas veces necesitamos ayuda, pero hay información que no queremos que salga de casa.

Por eso he desarrollado un chat de aula en el que contesta una IA que funciona en un ordenador de la misma red. Entras con tu nombre y una clave, haces tu pregunta y ves qué IA te ha respondido y cuánto ha tardado. Las preguntas no van a ningún servicio externo y el chat no las guarda.

Elegí **WebSocket** porque mantiene la conexión abierta y la respuesta llega en cuanto está lista, sin que la página tenga que preguntar una y otra vez. Las IAs son programas aparte que usan Ollama, así que se pueden sumar más, y el servidor manda cada pregunta a la que tenga menos trabajo. También hay claves distintas para personas y para IAs, y límites para que nadie lo sature. Me basé en lo que hemos visto en clase, y la IA ha sido una excelente herramienta de apoyo (sí, IA para montar un chat de IA).

El servidor pasó **15 pruebas**, como claves incorrectas o una IA que se cae con una pregunta a medias. Con el modelo real, en tres preguntas cortas, tardó entre 2 y 10 segundos en mi equipo, que no tiene tarjeta gráfica dedicada.

Aún no cifra la conexión, así que no metería datos delicados de verdad hasta resolverlo. Lo siguiente es cifrarla y dar una cuenta a cada persona. ¡Gracias por leerme!
