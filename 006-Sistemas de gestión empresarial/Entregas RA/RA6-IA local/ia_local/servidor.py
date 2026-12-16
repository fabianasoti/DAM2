# Servidor de la aplicación: sirve la web, expone una pequeña API y avisa del progreso por WebSocket.
# Uso:  python servidor.py     y abrir http://127.0.0.1:8080
import asyncio
import json
import logging
import re
import shutil
import time
from pathlib import Path

from aiohttp import WSMsgType, web

from nucleo import afinado, basedatos, chat, ollama, paquete, qa, rag, scrap
from nucleo.rutas import CONFIG, DATOS, RAIZ, ErrorUsuario, Proyecto, listar_proyectos
from nucleo.tareas import GestorTareas

WEB = RAIZ / "web"
MAX_SUBIDA = 20 * 1024 * 1024      # tamaño máximo de un archivo de datos subido
MAX_PREGUNTA = 1000                # caracteres máximos de una pregunta del chat
NOMBRE_ARCHIVO = re.compile(r"[\w .()-]{1,100}\.(md|txt|jsonl)", re.IGNORECASE)

# Tareas que se pueden lanzar desde la web: nombre -> función(tarea, proyecto, **parámetros)
TAREAS = {
    "scrap": scrap.ejecutar,
    "qa": qa.generar,
    "indexar": rag.indexar,
    "afinar": afinado.ejecutar,
    "exportar": paquete.exportar,
    "importar": paquete.importar,
}


# ---------- Utilidades ----------

def proyecto_de(peticion):
    return Proyecto(peticion.match_info["proyecto"]).exigir()


async def leer_json(peticion):
    try:
        datos = await peticion.json()
    except ValueError:
        raise ErrorUsuario("Petición no válida")
    if not isinstance(datos, dict):
        raise ErrorUsuario("Petición no válida")
    return datos


@web.middleware
async def errores(request, handler):
    try:
        return await handler(request)
    except ErrorUsuario as error:
        return web.json_response({"error": str(error)}, status=400)


async def difundir(app, evento):
    for cliente in list(app["clientes"]):
        try:
            await cliente.send_json(evento)
        except (ConnectionError, RuntimeError):
            pass        # el navegador ya se ha ido


# ---------- API: proyectos y estado ----------

async def indice(peticion):
    return web.FileResponse(WEB / "index.html")


async def api_proyectos(peticion):
    return web.json_response({"proyectos": listar_proyectos()})


async def api_crear_proyecto(peticion):
    datos = await leer_json(peticion)
    proyecto = Proyecto(datos.get("nombre", ""))
    proyecto.crear(datos.get("tema", ""))
    return web.json_response({"nombre": proyecto.nombre})


def hay_gpu():
    # NVIDIA (nvidia-smi) o AMD con ROCm (rocm-smi / rocminfo)
    return any(shutil.which(programa) for programa in ("nvidia-smi", "rocm-smi", "rocminfo"))


async def api_sistema(peticion):
    # Qué hay disponible en este equipo: Ollama, modelos, GPU y opciones de afinado
    en_marcha = await asyncio.to_thread(ollama.disponible)
    modelos = await asyncio.to_thread(ollama.listar_modelos) if en_marcha else []
    modelos = [m for m in modelos if not m.startswith(CONFIG["modelo_embeddings"])]   # los de embeddings no conversan
    return web.json_response({
        "ollama": en_marcha, "modelos": modelos, "gpu": hay_gpu(),
        "modelo_qa": CONFIG["modelo_qa"], "modelo_embeddings": CONFIG["modelo_embeddings"],
        "afinado": {"modelos": afinado.MODELOS, "perfiles": list(afinado.PERFILES),
                    "cuantizaciones": afinado.CUANTIZACIONES},
    })


async def api_resumen(peticion):
    proyecto = proyecto_de(peticion)
    archivos = sorted(proyecto.md.glob("*.md")) if proyecto.md.exists() else []
    exportaciones = sorted(proyecto.exportaciones.glob("*.zip")) if proyecto.exportaciones.exists() else []
    ajustes = proyecto.ajustes_actuales()
    return web.json_response({
        "tema": proyecto.tema,
        "documentos": [{"nombre": a.name, "bytes": a.stat().st_size} for a in archivos],
        "qa": basedatos.contar_qa(proyecto),
        "valoraciones": basedatos.contar_valoraciones(proyecto),
        "ejemplos": afinado.resumen_dataset(proyecto),
        "fragmentos_rag": await asyncio.to_thread(rag.contar, proyecto),
        "modelo_afinado": ajustes.get("modelo_afinado"),
        "exportaciones": [{"nombre": z.name, "bytes": z.stat().st_size} for z in exportaciones],
    })


# ---------- API: tareas ----------

async def api_lanzar_tarea(peticion):
    proyecto = proyecto_de(peticion)
    nombre = peticion.match_info["tarea"]
    if nombre not in TAREAS:
        raise ErrorUsuario("Tarea desconocida")
    parametros = await leer_json(peticion)
    peticion.app["tareas"].lanzar(nombre, TAREAS[nombre], proyecto, parametros)
    return web.json_response({"ok": True})


async def api_cancelar(peticion):
    peticion.app["tareas"].cancelar()
    return web.json_response({"ok": True})


# ---------- API: datos ----------

async def api_subir(peticion):
    # Sube un archivo propio: .md/.txt se guardan como documento; .jsonl se importa como preguntas/respuestas
    proyecto = proyecto_de(peticion)
    campo = await (await peticion.multipart()).next()
    if campo is None or not campo.filename or not NOMBRE_ARCHIVO.fullmatch(campo.filename):
        raise ErrorUsuario("Sube un archivo .md, .txt o .jsonl (nombre sin caracteres raros)")
    contenido = bytearray()
    while trozo := await campo.read_chunk():
        contenido += trozo
        if len(contenido) > MAX_SUBIDA:
            raise ErrorUsuario("El archivo es demasiado grande (máximo 20 MB)")
    try:
        texto = contenido.decode("utf-8")
    except UnicodeDecodeError:
        raise ErrorUsuario("El archivo debe estar en UTF-8")

    nombre = campo.filename
    if nombre.lower().endswith(".jsonl"):
        nuevas = qa.importar_jsonl(proyecto, texto)
        return web.json_response({"mensaje": "Importadas %d preguntas/respuestas" % nuevas})
    scrap.guardar_md(proyecto, Path(nombre).stem, "archivo subido: " + nombre, texto)
    return web.json_response({"mensaje": "Documento guardado"})


async def api_documento_borrar(peticion):
    proyecto = proyecto_de(peticion)
    archivo = proyecto.md / Path(peticion.match_info["archivo"]).name     # .name evita salirse de la carpeta
    if not archivo.is_file():
        raise ErrorUsuario("No existe ese documento")
    archivo.unlink()
    return web.json_response({"ok": True})


# ---------- API: preguntas y respuestas, valoraciones ----------

async def api_listar_qa(peticion):
    proyecto = proyecto_de(peticion)
    consulta = peticion.query
    pagina = int(consulta["pagina"]) if consulta.get("pagina", "").isdigit() else 0
    total, filas = basedatos.listar_qa(proyecto, consulta.get("estado"), consulta.get("texto", ""), 10, pagina * 10)
    return web.json_response({"total": total, "filas": filas})


async def api_cambiar_qa(peticion):
    proyecto = proyecto_de(peticion)
    if not peticion.match_info["id"].isdigit():
        raise ErrorUsuario("Identificador no válido")
    datos = await leer_json(peticion)
    basedatos.cambiar_qa(proyecto, int(peticion.match_info["id"]), datos.get("estado"),
                         datos.get("pregunta"), datos.get("respuesta"))
    return web.json_response({"ok": True})


async def api_valorar(peticion):
    proyecto = proyecto_de(peticion)
    datos = await leer_json(peticion)
    pregunta, respuesta = datos.get("pregunta"), datos.get("respuesta")
    if not isinstance(pregunta, str) or not isinstance(respuesta, str) or not pregunta.strip():
        raise ErrorUsuario("Falta la pregunta o la respuesta")
    basedatos.registrar_valoracion(proyecto, pregunta, respuesta, datos.get("valoracion"),
                                   str(datos.get("correccion") or ""), str(datos.get("modelo") or ""),
                                   datos.get("fuentes") if isinstance(datos.get("fuentes"), list) else [])
    return web.json_response({"ok": True})


async def api_descargar(peticion):
    proyecto = proyecto_de(peticion)
    archivo = proyecto.exportaciones / Path(peticion.match_info["archivo"]).name
    if archivo.suffix != ".zip" or not archivo.is_file():
        raise ErrorUsuario("No existe ese paquete")
    return web.FileResponse(archivo, headers={"Content-Disposition": 'attachment; filename="%s"' % archivo.name})


# ---------- WebSocket: progreso de tareas y chat ----------

async def desde_hilo(funcion):
    # Ejecuta un generador (bloqueante) en otro hilo y va entregando sus resultados según salen
    cola, bucle = asyncio.Queue(), asyncio.get_running_loop()
    FIN = object()

    def trabajo():
        try:
            for elemento in funcion():
                bucle.call_soon_threadsafe(cola.put_nowait, elemento)
        except Exception as error:
            bucle.call_soon_threadsafe(cola.put_nowait, error)
        bucle.call_soon_threadsafe(cola.put_nowait, FIN)

    hilo = asyncio.create_task(asyncio.to_thread(trabajo))
    while (elemento := await cola.get()) is not FIN:
        if isinstance(elemento, Exception):
            raise elemento
        yield elemento
    await hilo


async def responder(ws, datos):
    identificador = datos.get("id")
    inicio = time.monotonic()
    try:
        pregunta = datos.get("pregunta")
        if not isinstance(pregunta, str) or not pregunta.strip() or len(pregunta) > MAX_PREGUNTA:
            raise ErrorUsuario("Escribe una pregunta (máximo %d caracteres)" % MAX_PREGUNTA)
        modelo = datos.get("modelo")
        if not isinstance(modelo, str) or not modelo:
            raise ErrorUsuario("Elige un modelo")
        proyecto = Proyecto(datos.get("proyecto", "")).exigir()
        historial = datos.get("historial") if isinstance(datos.get("historial"), list) else []

        mensajes, fuentes = await asyncio.to_thread(chat.preparar, proyecto, pregunta.strip(), historial,
                                                    bool(datos.get("rag")))
        await ws.send_json({"tipo": "chat_inicio", "id": identificador, "fuentes": fuentes})
        async for texto in desde_hilo(lambda: ollama.chat_stream(modelo, mensajes, {"temperature": 0.3})):
            await ws.send_json({"tipo": "chat_token", "id": identificador, "texto": texto})
        await ws.send_json({"tipo": "chat_fin", "id": identificador, "segundos": round(time.monotonic() - inicio, 1)})
    except ErrorUsuario as error:
        await ws.send_json({"tipo": "chat_error", "id": identificador, "mensaje": str(error)})
    except Exception as error:      # fallo inesperado: se avisa para que el chat no se quede esperando
        print("Error en el chat:", repr(error))
        await ws.send_json({"tipo": "chat_error", "id": identificador, "mensaje": "Error inesperado: %s" % error})


async def websocket(peticion):
    ws = web.WebSocketResponse(max_msg_size=64 * 1024)
    await ws.prepare(peticion)
    peticion.app["clientes"].add(ws)
    await ws.send_json(peticion.app["tareas"].instantanea())
    activas = set()
    try:
        async for mensaje in ws:
            if mensaje.type != WSMsgType.TEXT:
                continue
            try:
                datos = json.loads(mensaje.data)
            except ValueError:
                continue
            if isinstance(datos, dict) and datos.get("tipo") == "pregunta":
                tarea = asyncio.create_task(responder(ws, datos))
                activas.add(tarea)
                tarea.add_done_callback(activas.discard)
    finally:
        peticion.app["clientes"].discard(ws)
        for tarea in activas:
            tarea.cancel()
    return ws


# ---------- Arranque ----------

async def iniciar(app):
    bucle = asyncio.get_running_loop()
    # Las tareas corren en hilos: este puente entrega sus avisos al bucle del servidor
    app["tareas"] = GestorTareas(lambda evento: asyncio.run_coroutine_threadsafe(difundir(app, evento), bucle))


def crear_app():
    app = web.Application(middlewares=[errores], client_max_size=MAX_SUBIDA + 1024 * 1024)
    app["clientes"] = set()
    app.on_startup.append(iniciar)
    p = "/api/proyectos/{proyecto}"
    app.add_routes([
        web.get("/", indice),
        web.static("/web", WEB),
        web.get("/ws", websocket),
        web.get("/api/proyectos", api_proyectos),
        web.post("/api/proyectos", api_crear_proyecto),
        web.get("/api/sistema", api_sistema),
        web.get(p, api_resumen),
        web.post(p + "/tareas/{tarea}", api_lanzar_tarea),
        web.post("/api/cancelar", api_cancelar),
        web.post(p + "/subir", api_subir),
        web.delete(p + "/documentos/{archivo}", api_documento_borrar),
        web.get(p + "/qa", api_listar_qa),
        web.post(p + "/qa/{id}", api_cambiar_qa),
        web.post(p + "/valoraciones", api_valorar),
        web.get(p + "/descargas/{archivo}", api_descargar),
    ])
    return app


if __name__ == "__main__":
    logging.basicConfig(level=logging.WARNING)     # que los errores inesperados salgan por la terminal
    DATOS.mkdir(exist_ok=True)
    print("Abre http://%s:%d en el navegador" % (CONFIG["host"], CONFIG["puerto"]))
    web.run_app(crear_app(), host=CONFIG["host"], port=CONFIG["puerto"], print=None)
