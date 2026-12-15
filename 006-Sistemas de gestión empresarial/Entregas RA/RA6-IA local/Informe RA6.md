# RA6 · IA local entrenada con datos propios

**Módulo:** Sistemas de gestión empresarial · **Tema elegido:** el universo de Harry Potter (pociones)

## 1. Objetivo

Desarrollar una IA que se ejecute en local y que haya sido entrenada con datos propios, siguiendo el proceso visto en
clase (Markdown → preguntas y respuestas → afinado → modelo en Ollama → RAG), pero ampliándolo:

- Los datos **no vienen dados**: se obtienen de una wiki con un *scraper* propio.
- Todo el proceso se maneja desde **una interfaz web** (barra de progreso, revisión de datos y chat).
- El usuario puede dar **👍/👎** a las respuestas y esas valoraciones se usan en el siguiente afinado.

## 2. Qué se ha construido

Aplicación en `ia_local/` (Python + aiohttp + WebSocket, interfaz en HTML/CSS/JS sin librerías). Cinco pasos:

| Paso | Qué hace | Relación con clase |
|---|---|---|
| 1 · Datos | Descarga páginas de una wiki (API de MediaWiki) o admite un archivo propio; las guarda en Markdown | `001 request.py` |
| 2 · Preguntas | Un modelo de Ollama crea preguntas y respuestas; se revisan con 👍/👎 y se pueden editar | `002 qa.py` |
| 3 · Entrenar | Afinado LoRA/QLoRA de Qwen2.5 → fusión → GGUF → cuantización → `ollama create` | `003 afinar.py` |
| 4 · Conversar | Chat con streaming, con o sin RAG, y valoración de cada respuesta | `004 rag.py` + `ollama run` |
| 5 · Llevártela | Exporta/importa el modelo en un `.zip` para usarlo en otro equipo | — |

Mejoras sobre lo visto en clase: progreso en directo con cancelación, gráfica del error, revisión de preguntas,
reutilización del entrenamiento si no cambian los datos, modo CPU para pruebas y mensajes de error comprensibles.
Estructura y manejo en [`ia_local/README.md`](ia_local/README.md).

## 3. Datos

- **Fuente:** wiki de Harry Potter en español (Fandom), categoría *Pociones*. Contenido bajo licencia **CC-BY-SA**.
- **Obtención:** API oficial `api.php`, con pausa de 0,5 s entre peticiones. Se descartan las páginas de menos de 400 caracteres.
- **Resultado:** 26 documentos Markdown (88 KB). La ficha de cada página (ingredientes, efectos…) se convierte en lista de datos.
- **Preguntas y respuestas:** generadas con `gemma3:4b` sobre 14 fragmentos de texto → **84 pares** utilizables
  ([`evidencias/dataset-preguntas.jsonl`](evidencias/dataset-preguntas.jsonl)).

## 4. Entrenamiento realizado

| | |
|---|---|
| Modelo base | Qwen2.5-0.5B-Instruct |
| Técnica | LoRA (rango 16), 8,8 M parámetros entrenables de 502 M (1,75 %) |
| Ejemplos | 84 (75 de entrenamiento y 9 de validación) |
| Ajustes | 3 épocas, contexto 1024, tasa de aprendizaje 1e-4 |
| Hardware | **Solo CPU** (8 núcleos, 7 GB de RAM). Duración: 8 min 12 s |
| Resultado | `harry-potter-ft.gguf` cuantizado a Q4_K_M: **0,37 GB**, importado en Ollama |

Esta ejecución es una **prueba de que la cadena completa funciona** en un equipo sin GPU. El entrenamiento con
tarjeta NVIDIA (QLoRA en 4 bits, modelos de 1,5B a 7B) está implementado en el mismo programa, pero **no se ha podido
probar todavía** porque el equipo de desarrollo no tiene GPU.

### Evolución del error (*loss*)

| Paso | 2 | 6 | 12 | 18 | 24 | 30 |
|---|---|---|---|---|---|---|
| Loss de entrenamiento | 2,17 | 1,72 | 1,47 | 1,52 | 0,97 | 1,32 |

Error de validación al final de cada época: 1,336 → 1,321 → 1,321. El error baja (el modelo aprende algo), pero
poco, como era de esperar con tan pocos datos. Métricas completas: [`evidencias/metricas.json`](evidencias/metricas.json).

## 5. Resultados de las pruebas

**Modelo afinado sin RAG** (solo lo aprendido):

| Pregunta | Respuesta del modelo | ¿Correcta? |
|---|---|---|
| ¿Qué es el Brebaje bocazas? | «Un tipo de bicho que se alimenta de los huesos de las personas» | No |
| ¿Qué hace el Crecehuesos? | «Es un huevo que se alimenta de los huesos de una criatura…» | No |
| ¿Quién es el presidente de Francia? | «François Hollande» | Dato antiguo |

**Modelo afinado con RAG** (consultando los documentos):

| Pregunta | Respuesta del modelo | ¿Correcta? |
|---|---|---|
| ¿Qué es el Brebaje bocazas? | «Una poción que causa que el bebedor hable sin sentido» | Sí |
| ¿Qué hace el Crecehuesos? | «Un remedio casero para los cortes y abrasiones…» | Parcial (es una poción que restaura los huesos; no los menciona) |

## 6. Conclusiones y limitaciones

- La cadena completa funciona de extremo a extremo: datos → Markdown → preguntas → afinado → GGUF → Ollama → chat.
- **El modelo afinado de esta prueba es malo por sí solo**: 0,5B parámetros, 84 ejemplos y 3 épocas no bastan para
  memorizar hechos y el modelo inventa. Es coherente con lo explicado en clase: el afinado enseña *estilo y formato*, y
  los datos que pueden cambiar o deben ser exactos conviene ponerlos en el **RAG**, que sí mejora las respuestas.
- Mejoras previstas al disponer de GPU: modelo de 1,5B o 3B, más páginas (cientos de ejemplos), revisión de las
  preguntas con 👍/👎 y repetir el afinado con las valoraciones del chat.
- El archivo `.gguf` (0,37 GB) **no se incluye en el repositorio** (supera el límite de GitHub y no es texto). Se
  reproduce con la aplicación y se puede llevar a otro equipo con el paso 5 (paquete `.zip`).

## 7. Cómo reproducirlo

```bash
cd ia_local
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python servidor.py        # abrir http://127.0.0.1:8090
```

Para entrenar hace falta además `requirements-gpu.txt` (con tarjeta NVIDIA) o la versión CPU de PyTorch (solo pruebas).

## 8. Evidencias incluidas

- [`evidencias/dataset-preguntas.jsonl`](evidencias/dataset-preguntas.jsonl): las 84 preguntas y respuestas usadas.
- [`evidencias/metricas.json`](evidencias/metricas.json): métricas del entrenamiento.
- [`evidencias/Modelfile`](evidencias/Modelfile): configuración del modelo en Ollama.
- [`evidencias/modelo.json`](evidencias/modelo.json): datos del modelo generado.
