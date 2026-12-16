# Cliente mínimo de Ollama (el servidor local de modelos)
import json
import os
import time

import requests

from .rutas import CONFIG, ErrorUsuario

# OLLAMA_URL (la pone arrancar.sh en WSL) tiene prioridad sobre config.json
URL = os.environ.get("OLLAMA_URL", CONFIG["ollama"])


class ErrorOllama(ErrorUsuario):
    """Ollama no está disponible, no tiene el modelo o ha fallado."""


MENSAJE_SIN_OLLAMA = "No se puede conectar con Ollama. ¿Está iniciado? (comando: ollama serve)"


def _peticion(metodo, ruta, **opciones):
    try:
        respuesta = requests.request(metodo, URL + ruta, timeout=opciones.pop("timeout", 600), **opciones)
    except requests.ConnectionError:
        raise ErrorOllama(MENSAJE_SIN_OLLAMA)
    except requests.RequestException as error:
        raise ErrorOllama("Error al hablar con Ollama: %s" % error)
    if respuesta.status_code == 404:
        raise ErrorOllama("Ollama no tiene ese modelo. Instálalo con: ollama pull <modelo>")
    if not respuesta.ok:
        raise ErrorOllama("Ollama respondió con error %d: %s" % (respuesta.status_code, respuesta.text[:200]))
    return respuesta


def disponible():
    try:
        return requests.get(URL + "/api/tags", timeout=2).ok
    except requests.RequestException:
        return False


def listar_modelos():
    return sorted(m["name"] for m in _peticion("GET", "/api/tags", timeout=10).json().get("models", []))


def chat_json(modelo, mensajes, opciones=None, reintentos=3):
    # Pide una respuesta en JSON y la devuelve ya convertida. Reintenta si el JSON llega mal.
    ultimo_error = None
    for intento in range(1, reintentos + 1):
        cuerpo = {"model": modelo, "messages": mensajes, "stream": False, "format": "json",
                  "keep_alive": "30m", "options": opciones or {}}
        contenido = _peticion("POST", "/api/chat", json=cuerpo)
        try:
            return json.loads(contenido.json()["message"]["content"])
        except (ValueError, KeyError) as error:
            ultimo_error = error
            time.sleep(intento)
    raise ErrorUsuario("El modelo no devolvió un JSON válido: %s" % ultimo_error)


def chat_stream(modelo, mensajes, opciones=None):
    # Genera la respuesta trozo a trozo (para escribirla en pantalla mientras se calcula)
    cuerpo = {"model": modelo, "messages": mensajes, "stream": True, "options": opciones or {}}
    respuesta = _peticion("POST", "/api/chat", json=cuerpo, stream=True)
    for linea in respuesta.iter_lines():
        if not linea:
            continue
        datos = json.loads(linea)
        if datos.get("error"):
            raise ErrorOllama("%s" % datos["error"])
        texto = datos.get("message", {}).get("content", "")
        if texto:
            yield texto


def embeddings(modelo, textos):
    datos = _peticion("POST", "/api/embed", json={"model": modelo, "input": textos}).json()
    vectores = datos.get("embeddings")
    if not vectores or len(vectores) != len(textos):
        raise ErrorOllama("Ollama no devolvió los embeddings esperados")
    return vectores
