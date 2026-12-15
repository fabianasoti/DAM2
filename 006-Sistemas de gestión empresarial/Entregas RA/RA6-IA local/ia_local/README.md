# RA6 · IA local entrenada con tus propios datos

Aplicación web que recorre todo el proceso visto en clase, con datos propios (por defecto, la wiki de Harry Potter):

```
wiki / archivo ──► Markdown ──► preguntas y respuestas ──► afinado (QLoRA) ──► GGUF ──► Ollama ──► chat
                       └──────► RAG (ChromaDB) ─────────────────────────────────────────────────┘
                                                            👍/👎 en el chat ──► próximo afinado
```

| Paso de clase | En esta aplicación |
|---|---|
| `001 request.py` (descargar el .md) | Paso **1 · Datos**: scrap de una wiki (API de MediaWiki) o subida de un archivo |
| `002 qa.py` (preguntas y respuestas) | Paso **2 · Preguntas**: generación + revisión con 👍/👎 |
| `003 afinar.py` (QLoRA → GGUF → Ollama) | Paso **3 · Entrenar**: barra de progreso, gráfica de loss y registro |
| `004 rag.py` (ChromaDB) | Botón «Indexar para el RAG» + opción «Usar RAG» en el chat |
| `ollama run` | Paso **4 · Conversar**, con 👍/👎 en cada respuesta |
| — | Paso **5 · Llevártela**: exportar el modelo afinado y usarlo en otro equipo |

## Dos equipos, un mismo programa

- **Equipo con GPU NVIDIA (casa)**: scrap, preguntas y respuestas, **afinado** y exportación. Linux o WSL2.
- **Tu equipo (sin GPU)**: importas el paquete y chateas con la IA afinada (con o sin RAG).

## Instalación

Necesitas Python 3.10+ y [Ollama](https://ollama.com) en marcha en los dos equipos.

```bash
sudo apt install -y python3-venv python3-pip   # solo si tu Ubuntu no los trae
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
ollama pull bge-m3          # embeddings del RAG
ollama pull qwen2.5:7b      # modelo que genera las preguntas (cambiable en config.json)
```

Solo en el **equipo con GPU**, además:

```bash
pip install torch --index-url https://download.pytorch.org/whl/cu128
pip install -r requirements-gpu.txt
sudo apt install -y git cmake build-essential python3-venv   # para llama.cpp (conversión a GGUF)
```

## Uso

```bash
python servidor.py          # y abrir http://127.0.0.1:8090
```

### En el equipo con GPU

1. **Nuevo proyecto**: nombre `harry-potter`, tema «el universo de Harry Potter».
2. **Datos** → descarga (por ejemplo, categoría `Pociones`, 30 páginas) → «Indexar para el RAG».
3. **Preguntas** → «Crear preguntas» → revisa con 👍 (aprobar) / 👎 (descartar) / Editar.
4. **Entrenar** → elige cuánto estudiar → «Empezar a entrenar». La primera vez descarga el modelo base y prepara
   llama.cpp (tarda). Al terminar crea el modelo en Ollama.
5. **Conversar** → elige el modelo afinado → pregunta. Valora las respuestas.
6. **Llevártela** → «Crear el archivo .zip».

### En tu equipo

1. Copia el `.zip` al equipo, crea un proyecto y abre el paso **Llevártela** → pega la ruta del `.zip` → «Importar».
2. En **Conversar** aparece el modelo afinado. Para usar el RAG pulsa antes «Indexar para el RAG» (los documentos vienen en el paquete).

## Cómo aprende de tu feedback

El 👍/👎 **no cambia el modelo al instante**: se acumula para el siguiente afinado.

- 👍 en el chat → la pareja pregunta/respuesta se aprueba y entra en el dataset.
- 👎 en el chat → se registra; si escribes la respuesta correcta, esa corrección entra en el dataset.
- 👎 en la revisión de preguntas generadas → se descarta y no se usa para entrenar.

Tras valorar, vuelve a pulsar «Empezar a entrenar» para que el modelo tenga en cuenta tus valoraciones.

## Estructura

```
servidor.py        servidor web (HTTP + WebSocket)
config.json        puerto, modelos de Ollama...
web/               interfaz (index.html, estilo.css, app.js)
nucleo/
  scrap.py         wiki → Markdown          qa.py        Markdown → preguntas/respuestas
  rag.py           ChromaDB                 chat.py      prepara la conversación (RAG + historial)
  afinado.py       orquesta el afinado      entrenar.py  QLoRA + fusión (subproceso con GPU)
  paquete.py       exportar / importar      basedatos.py SQLite del proyecto
  tareas.py        tareas con progreso      ollama.py    cliente de Ollama
datos/<proyecto>/  md/, proyecto.db, chroma/, modelo/, exportaciones/   (se genera; no se sube a git)
```

## Notas

- El contenido de Fandom es **CC-BY-SA**: cita la wiki como fuente. El scrap usa la API oficial con pausa entre peticiones.
- El servidor escucha solo en `127.0.0.1`. No lo expongas a internet: lanza tareas y descarga URLs.
- Modelos base admitidos: Qwen2.5 de 0.5B a 7B. Con una GPU de 8 GB, usa 1.5B o 3B.
- Si cambias los documentos o el modelo de embeddings, vuelve a indexar el RAG.
