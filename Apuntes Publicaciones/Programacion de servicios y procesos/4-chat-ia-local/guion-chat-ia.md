# Guion de vídeo: Chat con IA local (2 min 30 s)

## Antes de grabar
- Con `websockets` instalado, inicia Ollama con el modelo `gemma3:4b`.
- Terminal 1: `python3 servidor.py` (en `proyecto/`). Terminal 2: `python3 ia.py`. Si tienes un segundo equipo, otra IA con `python3 ia.py --servidor ws://IP:8765 --nombre ia-2`.
- Navegador con la URL del chat, dos ventanas (dos usuarios). Clave del aula: la de `configuracion.json`.
- Ensaya las preguntas antes: en mi prueba las respuestas tardaron de 2 a 9,5 s (la primera es más lenta). Haz una pregunta de calentamiento antes de grabar.
- Si `pasarela.py` u otro programa usa el puerto 8765, cambia `puerto` en `configuracion.json` y abre la página con `?puerto=NUEVO`.

## Guion
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Pantalla de entrada | Usar IA sin que las preguntas salgan de la red. |
| 0:20-0:40 | Clave mala y luego la buena | Se entra con la clave del aula. |
| 0:40-1:30 | Pregunta y respuesta | Responde Ollama en este equipo; se ve el tiempo. |
| 1:30-2:00 | Segunda IA o segunda ventana | El servidor reparte las preguntas. |
| 2:00-2:30 | Parar la IA y preguntar | Avisa si no hay IA. Límites. |

## Si algo falla
- Ollama no arranca: usa `python3 ia.py --simulada` y **dilo en el vídeo** ("modo simulado"); las respuestas llevan la etiqueta.
- No conecta: comprueba que `servidor.py` sigue activo y el puerto 8765.
- La respuesta tarda demasiado: usa una pregunta corta o la IA simulada.
- Muestra `pruebas/salida-pruebas.txt` como evidencia.
