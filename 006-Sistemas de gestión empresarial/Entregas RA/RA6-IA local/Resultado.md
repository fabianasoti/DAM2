# RA6 · Resultado: qué se ha hecho y qué se ha aprendido

Este documento resume el trabajo realizado, cómo funciona la aplicación, las adaptaciones que se hicieron al código y lo
aprendido sobre el afinado (*fine-tuning*) de modelos de lenguaje. El detalle técnico y las pruebas del primer
entrenamiento están en [`Informe RA6.md`](Informe%20RA6.md).

## 1. Resumen

Se ha construido una IA que se ejecuta en local y que se ha entrenado con datos propios (la wiki de Harry Potter en
español), manejada por completo desde una interfaz web. El proceso completo es:

```
wiki ──► Markdown ──► preguntas y respuestas ──► afinado (LoRA) ──► GGUF ──► Ollama ──► chat
                └──────► RAG (ChromaDB) ───────────────────────────────────────────────┘
                                                   👍/👎 en el chat ──► próximo afinado
```

El trabajo se reparte en dos carpetas:

| Carpeta | Qué contiene |
|---|---|
| `ia_local/` | Aplicación completa: descarga de datos, preguntas y respuestas, entrenamiento, RAG y chat con valoraciones |
| `interfaz_chat_ia/` | Chat multiusuario por WebSocket, con un servidor que reparte las preguntas entre varias IAs conectadas |

## 2. Cómo funciona la página (`ia_local`)

La página tiene cinco pasos, que reproducen lo visto en clase pero con interfaz gráfica:

1. **Datos.** Se descargan páginas de una wiki mediante su API (MediaWiki) o se sube un archivo propio. Se guardan en
   Markdown. Este paso incluye el botón «Preparar consulta», que indexa los documentos para el RAG.
2. **Preguntas.** Un modelo de Ollama (`gemma3:12b`) genera preguntas y respuestas a partir de los documentos. Cada par
   se revisa con 👍 (aprobar), 👎 (descartar) o se edita.
3. **Entrenar.** Se elige el modelo base, el perfil (rápido, equilibrado o calidad) y se lanza el afinado, con barra de
   progreso, gráfica del error (*loss*) y registro en directo. Al terminar se crea el modelo en Ollama.
4. **Conversar.** Chat con respuesta en directo (*streaming*), con o sin RAG. Cada respuesta se puede valorar con 👍/👎.
5. **Llevártela.** Exporta el modelo afinado a un `.zip` para usarlo en otro equipo.

**Cómo aprende de las valoraciones.** El 👍/👎 no cambia el modelo al instante: se acumula para el siguiente afinado. Un
👍 añade la pareja pregunta/respuesta al conjunto de entrenamiento; un 👎 con la respuesta correcta escrita añade esa
corrección. Después se vuelve a entrenar y el modelo tiene en cuenta lo valorado.

## 3. Relación con el otro proyecto y programación por hilos

La aplicación `ia_local` aprovecha el enfoque del chat multiusuario `interfaz_chat_ia`, que ya resolvía los problemas
de fondo de una interfaz de IA:

- **Comunicación por WebSocket.** Navegador y servidor intercambian mensajes JSON (`pregunta`, `respuesta`, `progreso`,
  `chat_token`...). Así la página recibe el avance de una tarea larga o cada trozo de la respuesta sin recargar.
- **Una IA lenta no debe bloquear el servidor.** Llamar a Ollama es una operación bloqueante. En `interfaz_chat_ia/ia.py`
  se ejecuta con `asyncio.to_thread`, en otro hilo, para que la conexión siga atendiendo mientras el modelo piensa. Con
  la misma idea, `ia_local/servidor.py` tiene la función `desde_hilo`, que ejecuta en un hilo el generador de Ollama y
  va entregando cada trozo de texto al WebSocket según sale.
- **Tareas largas en segundo plano.** Descargar, generar preguntas o entrenar tarda minutos. `nucleo/tareas.py` las
  ejecuta en un hilo aparte, una a la vez, y lanza el entrenamiento como **subproceso**, leyendo su salida línea a línea
  para convertirla en progreso. Permite además **cancelar** la tarea y, si el entrenamiento falla, no se cae el
  servidor, y al terminar se libera toda la memoria de la GPU.
- **Lo que aporta `interfaz_chat_ia` por sí mismo.** Un servidor que atiende a varios usuarios a la vez, con límite de
  longitud de la pregunta, límite de preguntas por minuto, claves distintas para usuarios e IAs, y reparto de cada
  pregunta a la IA con menos trabajo pendiente. Es la versión «de aula» del chat; `ia_local` es la versión completa
  para un solo usuario (escucha solo en `127.0.0.1`).

Idea principal: el servidor web no hace el trabajo pesado; lo delega en hilos o subprocesos y solo reenvía mensajes por
el WebSocket.

## 4. Adaptaciones hechas al código

| Cambio | Motivo |
|---|---|
| Se ejecuta en **WSL** y **Ollama en Windows** (usa la gráfica AMD). Un `arrancar.sh` por proyecto lanza todo con un comando y **detecta solo la IP de Windows**. | La red de WSL es NAT: desde Ubuntu, `127.0.0.1` no llega a Ollama en Windows, y la IP de Windows cambia al reiniciar |
| Variable `OLLAMA_URL` que tiene prioridad sobre `config.json` (en `ia.py` y `nucleo/ollama.py`). | Poder cambiar la dirección de Ollama sin tocar los archivos de configuración |
| Modelo de preguntas `gemma3:12b` en lugar de `qwen2.5:7b`. | Ya estaba descargado y cabe entero en los 16 GB de la gráfica |
| `entrenar.py` con **modo AMD (ROCm)**: carga el modelo en 16 bits, sin 4 bits ni `bitsandbytes`. Detección de GPU NVIDIA o AMD en el servidor. Se añadió `requirements-amd.txt`. | El código original solo contemplaba NVIDIA (CUDA) |
| **Cuaderno de Google Colab** (`ia_local/colab/entrenar_en_colab.ipynb`) y `exportar_dataset.py`. | Entrenar en una GPU NVIDIA T4 de la nube (ver apartado 6) |
| `.gitignore` con `*.gguf`. | El modelo pesa ~1 GB y GitHub rechaza archivos de más de 100 MB |

## 5. Qué se ha aprendido sobre el afinado

- **Afinado frente a RAG.** El afinado enseña *estilo y formato* de respuesta; no es una buena forma de memorizar datos.
  Los hechos que deben ser exactos o que pueden cambiar conviene ponerlos en el **RAG**, que busca fragmentos de los
  documentos y se los da al modelo. En las pruebas, el modelo pequeño sin RAG inventaba y con RAG acertaba.
- **LoRA y QLoRA.** En lugar de reentrenar todos los parámetros, se entrena un adaptador pequeño (~1,75 % de los
  parámetros). QLoRA además carga el modelo base en 4 bits para que quepa en menos memoria.
- **El error (*loss*).** Se mide sobre un 10 % de datos de validación que el modelo no ve. Si el error de entrenamiento
  baja pero el de validación no, el modelo memoriza y no generaliza.
- **Del modelo al chat.** El adaptador se fusiona con el modelo base, se convierte a **GGUF** (formato de llama.cpp) y se
  **cuantiza** (Q4_K_M) para reducir su tamaño. Un `Modelfile` indica a Ollama la plantilla de chat (ChatML en Qwen2.5).
- **Calidad de los datos.** Las preguntas generadas por otra IA necesitan revisión humana; por eso existe el 👍/👎.
- **Hardware.** Se necesita una GPU compatible con el software. PyTorch y `bitsandbytes` están pensados para NVIDIA
  (CUDA); en AMD hace falta ROCm, que según la documentación de AMD solo se soporta en Windows 11. Como el equipo
  usa Windows 10 y no se pudo comprobar que funcione, se entrenó en Colab.

## 6. Entrenamientos realizados

Mismo conjunto de datos (84 preguntas y respuestas), 3 épocas, contexto 1024, rango LoRA 16.

| | Prueba 1 (equipo sin GPU) | Prueba 2 (Google Colab) |
|---|---|---|
| Modelo base | Qwen2.5-0.5B-Instruct | Qwen2.5-1.5B-Instruct |
| Hardware | Solo CPU | GPU NVIDIA T4 (QLoRA, 4 bits) |
| Duración del entrenamiento | 8 min 12 s | 3 min 26 s |
| *Loss* de entrenamiento (final) | 1,458 | 1,345 |
| *Loss* de validación (final) | 1,321 | 1,125 |
| Tamaño del `.gguf` (Q4_K_M) | 0,37 GB | 0,99 GB |

Con un modelo tres veces mayor y una GPU, el entrenamiento fue más rápido y con menor error. Las dos cifras de *loss* no
son comparables al 100 % porque los modelos son distintos, pero indican que el modelo mayor se ajusta mejor a los datos.
Las métricas completas están en `evidencias/metricas.json` (prueba 1) y `evidencias/metricas-colab-1.5b.json`
(prueba 2).

## 7. Problemas encontrados

- **WSL no veía Ollama.** Se resolvió con la IP de la puerta de enlace de WSL, `OLLAMA_HOST=0.0.0.0` en Windows y una
  regla de firewall. El modo de red «mirrored» de WSL no existe en Windows 10.
- **El firewall bloqueaba el puerto aunque se creara una regla para permitirlo.** Windows había creado reglas de
  *bloqueo* para `ollama.exe`, y el bloqueo tiene prioridad. Hubo que borrarlas.
- **La GPU AMD no sirve para entrenar con este código sin ROCm.** Se adaptó el código y se usó Colab para el
  entrenamiento real. La adaptación para AMD está hecha pero **no se ha podido probar**.

## 8. Conclusiones

- La cadena completa funciona de extremo a extremo y se maneja desde una única interfaz.
- Con muy pocos datos (84 ejemplos) el afinado aporta poco por sí solo; el RAG da respuestas más fiables. Para mejorar
  el modelo hacen falta más páginas, más preguntas revisadas y repetir el afinado con las valoraciones del chat.
- La arquitectura con WebSocket e hilos permite que la interfaz no se bloquee durante tareas largas ni durante las
  respuestas de la IA.
- El archivo del modelo (`harry-potter-ft.gguf`, ~1 GB) **no se sube al repositorio** (está en `.gitignore`); se
  conserva en `evidencias/` en local y se reproduce con la aplicación o con el cuaderno de Colab.
