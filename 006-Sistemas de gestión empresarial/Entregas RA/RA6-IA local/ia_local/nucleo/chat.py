# Prepara la conversación con la IA: si se activa el RAG, busca primero en el "manual" (los
# documentos) y se lo pasa al modelo como contexto; el modelo afinado aporta el estilo y lo aprendido.
from . import rag

MAX_HISTORIAL = 6           # mensajes anteriores que se reenvían al modelo
FRAGMENTOS_RAG = 4

INSTRUCCION_RAG = (
    "Responde usando el CONTEXTO de abajo. Si el contexto no contiene la respuesta, "
    "dilo claramente y no inventes datos.\n\nCONTEXTO:\n%s"
)


def preparar(proyecto, pregunta, historial, usar_rag):
    # Devuelve (mensajes para el modelo, fuentes consultadas)
    sistema = proyecto.prompt_sistema
    fuentes = []
    if usar_rag:
        trozos = rag.buscar(proyecto, pregunta, FRAGMENTOS_RAG)
        contexto = "\n\n".join("[%d] (%s)\n%s" % (i, t["fuente"], t["texto"]) for i, t in enumerate(trozos, 1))
        sistema += "\n\n" + INSTRUCCION_RAG % contexto
        fuentes = sorted({t["fuente"] for t in trozos})

    mensajes = [{"role": "system", "content": sistema}]
    for mensaje in historial[-MAX_HISTORIAL:]:
        if mensaje.get("role") in ("user", "assistant") and isinstance(mensaje.get("content"), str):
            mensajes.append({"role": mensaje["role"], "content": mensaje["content"]})
    mensajes.append({"role": "user", "content": pregunta})
    return mensajes, fuentes
