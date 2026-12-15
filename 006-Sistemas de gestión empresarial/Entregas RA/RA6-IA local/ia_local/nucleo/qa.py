# Convierte los documentos Markdown en pares pregunta/respuesta usando un modelo de Ollama.
# Es la misma idea que el "002 qa.py" de clase, guardando el resultado en la base de datos
# del proyecto (donde luego se pueden revisar con 👍/👎) y pudiendo reanudarse si se corta.
import hashlib

from . import basedatos, ollama
from .ollama import ErrorOllama
from .rutas import CONFIG, ErrorUsuario
from .texto import fragmentar

TAMANO_FRAGMENTO = 3000
SOLAPAMIENTO = 300
MINIMO_RESPUESTA = 20       # respuestas más cortas que esto se descartan

PLANTILLA_SISTEMA = """Eres un especialista en crear conjuntos de datos de entrenamiento para modelos de IA.
Transformas un texto sobre «{tema}» en preguntas y respuestas útiles.

REGLAS OBLIGATORIAS:
1. Usa exclusivamente la información del texto. No inventes nada.
2. Cada pregunta debe nombrar explícitamente de qué trata (el personaje, objeto, lugar o suceso),
   para que se entienda sin leer el texto. Evita «esto», «él», «el documento».
3. Cada respuesta debe ser completa y entenderse por sí sola.
4. Varía las preguntas: definiciones, características, causas, relaciones, fechas, usos...
5. No repitas preguntas. Si el texto da poca información, genera menos.
6. Escribe en español.
7. Devuelve únicamente un objeto JSON con este formato:
{{"qa": [{{"question": "...", "answer": "..."}}]}}"""


def titulo_del_documento(texto, archivo):
    primera = texto.splitlines()[0] if texto else ""
    return primera.lstrip("# ").strip() or archivo.stem


def generar_pares(modelo, tema, documento, fragmento, cantidad):
    mensajes = [
        {"role": "system", "content": PLANTILLA_SISTEMA.format(tema=tema)},
        {"role": "user", "content": "DOCUMENTO: %s\n\nGenera hasta %d preguntas y respuestas con este texto:\n\n%s"
                                    % (documento, cantidad, fragmento)},
    ]
    datos = ollama.chat_json(modelo, mensajes, {"temperature": 0.2, "num_ctx": 8192, "num_predict": 4096})
    pares = datos.get("qa") if isinstance(datos, dict) else None
    if not isinstance(pares, list):
        raise ErrorUsuario("Formato inesperado en la respuesta del modelo")
    return pares


def generar(tarea, proyecto, modelo="", preguntas_por_fragmento=8, max_fragmentos=0):
    # max_fragmentos = 0 -> procesar todos los fragmentos pendientes
    modelo = modelo or CONFIG["modelo_qa"]
    archivos = sorted(proyecto.md.glob("*.md"))
    if not archivos:
        raise ErrorUsuario("No hay documentos. Descarga o sube datos en la pestaña «Datos»")

    trabajo = []    # (documento, texto del fragmento, hash)
    for archivo in archivos:
        texto = archivo.read_text(encoding="utf-8")
        titulo = titulo_del_documento(texto, archivo)
        for fragmento in fragmentar(texto, TAMANO_FRAGMENTO, SOLAPAMIENTO):
            identificador = hashlib.sha256((archivo.name + fragmento).encode()).hexdigest()
            if not basedatos.fragmento_procesado(proyecto, identificador):
                trabajo.append((titulo, fragmento, identificador))

    if max_fragmentos:
        trabajo = trabajo[:int(max_fragmentos)]
    if not trabajo:
        tarea.log("Todos los fragmentos ya estaban procesados.")
        return

    tarea.log("%d fragmentos por procesar con %s" % (len(trabajo), modelo))
    nuevas = 0
    for numero, (titulo, fragmento, identificador) in enumerate(trabajo, 1):
        tarea.comprobar()
        tarea.progreso((numero - 1) / len(trabajo) * 100, "Fragmento %d/%d (%s)" % (numero, len(trabajo), titulo))
        try:
            pares = generar_pares(modelo, proyecto.tema, titulo, fragmento, int(preguntas_por_fragmento))
        except ErrorOllama:
            raise           # Ollama apagado o sin el modelo: no tiene sentido seguir
        except ErrorUsuario as error:
            tarea.log("Fragmento omitido (%s)" % error)
            continue

        for par in pares:
            if not isinstance(par, dict):
                continue
            pregunta, respuesta = str(par.get("question", "")).strip(), str(par.get("answer", "")).strip()
            if len(respuesta) >= MINIMO_RESPUESTA and basedatos.guardar_qa(proyecto, pregunta, respuesta, titulo):
                nuevas += 1
        basedatos.marcar_fragmento(proyecto, identificador)

    tarea.log("Preguntas nuevas: %d" % nuevas)


def importar_jsonl(proyecto, contenido):
    # Admite líneas con {"question": ..., "answer": ...}, como los .jsonl de clase.
    import json
    nuevas = 0
    for linea in contenido.splitlines():
        try:
            dato = json.loads(linea)
            if basedatos.guardar_qa(proyecto, str(dato["question"]), str(dato["answer"]),
                                    str(dato.get("source", "")), origen="subido"):
                nuevas += 1
        except (ValueError, KeyError, TypeError):
            continue
    return nuevas
