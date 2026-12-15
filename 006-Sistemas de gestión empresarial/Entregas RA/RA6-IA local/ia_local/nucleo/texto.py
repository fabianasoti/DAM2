# Utilidades de texto compartidas por el generador de preguntas y el RAG
import re
import unicodedata


def normalizar(texto):
    # Para comparar preguntas: sin mayúsculas, signos ni espacios repetidos
    texto = re.sub(r"[^\w\s]", "", texto.lower())
    return re.sub(r"\s+", " ", texto).strip()


def slug(texto):
    # "Poción Multijugos" -> "pocion-multijugos" (para nombres de archivo)
    sin_tildes = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    limpio = re.sub(r"[^a-z0-9]+", "-", sin_tildes.lower()).strip("-")
    return limpio[:80] or "documento"


def fragmentar(texto, tamano, solape):
    # Corta el texto en trozos de ~tamano caracteres, intentando acabar en un final de párrafo.
    # Cada trozo repite los últimos `solape` caracteres del anterior para no perder contexto.
    inicio = 0
    while inicio < len(texto):
        final = min(inicio + tamano, len(texto))
        if final < len(texto):
            corte = texto.rfind("\n\n", inicio + tamano // 2, final)
            if corte != -1:
                final = corte
        trozo = texto[inicio:final].strip()
        if trozo:
            yield trozo
        if final >= len(texto):
            break
        inicio = max(inicio + 1, final - solape)
