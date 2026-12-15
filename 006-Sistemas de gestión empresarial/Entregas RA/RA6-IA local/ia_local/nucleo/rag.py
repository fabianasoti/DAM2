# RAG: el "manual de consulta" de la IA.
# Los documentos se trocean y se guardan en ChromaDB junto a su embedding (un vector numérico que
# representa su significado). Al preguntar, se buscan los trozos más parecidos a la pregunta y se
# le pasan a la IA como contexto para que conteste con ellos.
import hashlib

import chromadb

from . import ollama
from .rutas import CONFIG, ErrorUsuario
from .texto import fragmentar

TAMANO = 1500
SOLAPE = 200
LOTE = 16                   # fragmentos que se envían juntos a Ollama para calcular sus embeddings
_clientes = {}


def coleccion(proyecto):
    ruta = str(proyecto.chroma)
    if ruta not in _clientes:
        _clientes[ruta] = chromadb.PersistentClient(path=ruta)
    nombre = "conocimiento-" + CONFIG["modelo_embeddings"].replace(":", "-")   # un índice por modelo
    return _clientes[ruta].get_or_create_collection(nombre, metadata={"hnsw:space": "cosine"})


def contar(proyecto):
    if not proyecto.chroma.exists():
        return 0
    return coleccion(proyecto).count()


def indexar(tarea, proyecto):
    archivos = sorted(proyecto.md.glob("*.md"))
    if not archivos:
        raise ErrorUsuario("No hay documentos. Descarga o sube datos en la pestaña «Datos»")
    col = coleccion(proyecto)
    existentes = set(col.get(include=[])["ids"])

    pendientes = []     # (id, texto, fuente)
    for archivo in archivos:
        texto = archivo.read_text(encoding="utf-8")
        for fragmento in fragmentar(texto, TAMANO, SOLAPE):
            identificador = hashlib.sha1((archivo.name + fragmento).encode()).hexdigest()
            if identificador not in existentes:
                pendientes.append((identificador, fragmento, archivo.name))

    if not pendientes:
        tarea.log("El índice ya estaba al día (%d fragmentos)." % len(existentes))
        return

    tarea.log("%d fragmentos nuevos que indexar con %s" % (len(pendientes), CONFIG["modelo_embeddings"]))
    for inicio in range(0, len(pendientes), LOTE):
        tarea.comprobar()
        lote = pendientes[inicio:inicio + LOTE]
        tarea.progreso(inicio / len(pendientes) * 100, "Indexando %d/%d" % (inicio, len(pendientes)))
        vectores = ollama.embeddings(CONFIG["modelo_embeddings"], [texto for _, texto, _ in lote])
        col.add(ids=[i for i, _, _ in lote], documents=[t for _, t, _ in lote],
                embeddings=vectores, metadatas=[{"fuente": f} for _, _, f in lote])
    tarea.log("Índice con %d fragmentos" % col.count())


def buscar(proyecto, pregunta, cantidad=5):
    if contar(proyecto) == 0:
        raise ErrorUsuario("El RAG está vacío. Indexa los documentos en la pestaña «Datos»")
    vector = ollama.embeddings(CONFIG["modelo_embeddings"], [pregunta])
    resultado = coleccion(proyecto).query(query_embeddings=vector, n_results=cantidad)
    return [{"texto": texto, "fuente": meta["fuente"], "distancia": distancia}
            for texto, meta, distancia in zip(resultado["documents"][0], resultado["metadatas"][0],
                                              resultado["distances"][0])]
