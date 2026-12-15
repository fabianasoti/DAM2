# Paquete de modelo: un .zip con todo lo necesario para usar la IA afinada en otro ordenador.
#   modelo/    -> el modelo (.gguf), su Modelfile y las métricas del entrenamiento
#   proyecto/  -> documentos Markdown, preguntas/respuestas con sus valoraciones y ajustes
# Se crea en el equipo con GPU (exportar) y se carga en el equipo donde se va a usar (importar).
import json
import shutil
import sqlite3
import zipfile
from pathlib import Path

from .rutas import ErrorUsuario

LEEME = """Paquete de IA local afinada
===========================
Para usarlo en otro equipo con Ollama instalado:
  1. Abre la aplicación (python servidor.py), crea un proyecto y ve a la pestaña «Paquete».
  2. Escribe la ruta de este .zip y pulsa «Importar».
También puedes hacerlo a mano:  ollama create <nombre> -f modelo/Modelfile
"""


def copia_de_base_datos(origen, destino):
    # backup() hace una copia coherente aunque la base de datos esté en uso
    con_origen, con_destino = sqlite3.connect(origen), sqlite3.connect(destino)
    with con_destino:
        con_origen.backup(con_destino)
    con_origen.close()
    con_destino.close()


def exportar(tarea, proyecto):
    informacion_ruta = proyecto.modelo / "modelo.json"
    if not informacion_ruta.exists():
        raise ErrorUsuario("Todavía no hay ningún modelo afinado en este proyecto")
    informacion = json.loads(informacion_ruta.read_text(encoding="utf-8"))
    gguf = proyecto.modelo / informacion["gguf"]
    if not gguf.exists():
        raise ErrorUsuario("No se encuentra el archivo del modelo (%s)" % gguf.name)

    proyecto.exportaciones.mkdir(parents=True, exist_ok=True)
    destino = proyecto.exportaciones / ("%s-%s.zip" % (informacion["nombre"], informacion["fecha"][:10]))
    copia_db = proyecto.exportaciones / "copia.db"
    copia_de_base_datos(proyecto.db, copia_db)

    archivos = [(gguf, "modelo/" + gguf.name), (proyecto.modelo / "Modelfile", "modelo/Modelfile"),
                (informacion_ruta, "modelo/modelo.json"), (proyecto.ajustes, "proyecto/proyecto.json"),
                (copia_db, "proyecto/proyecto.db")]
    if (proyecto.modelo / "metricas.json").exists():
        archivos.append((proyecto.modelo / "metricas.json", "modelo/metricas.json"))
    archivos += [(md, "proyecto/md/" + md.name) for md in sorted(proyecto.md.glob("*.md"))]

    total = sum(a.stat().st_size for a, _ in archivos)
    hecho = 0
    try:
        with zipfile.ZipFile(destino, "w") as paquete:
            paquete.writestr("LEEME.txt", LEEME)
            for archivo, nombre in archivos:
                tarea.comprobar()
                tarea.progreso(hecho / total * 100, "Comprimiendo %s" % nombre)
                paquete.write(archivo, nombre, compress_type=zipfile.ZIP_STORED if nombre.endswith(".gguf")
                              else zipfile.ZIP_DEFLATED)
                hecho += archivo.stat().st_size
    except BaseException:
        destino.unlink(missing_ok=True)     # no dejamos un paquete a medias
        raise
    finally:
        copia_db.unlink(missing_ok=True)
    tarea.log("Paquete creado: %s (%.2f GB)" % (destino, destino.stat().st_size / 1024 ** 3))


def extraer(paquete, miembro, carpeta_destino, relativo):
    # Extrae un archivo del zip dentro de carpeta_destino, sin salirse nunca de ella
    destino = (carpeta_destino / relativo).resolve()
    if carpeta_destino.resolve() not in destino.parents:
        raise ErrorUsuario("El paquete contiene rutas no válidas")
    destino.parent.mkdir(parents=True, exist_ok=True)
    with paquete.open(miembro) as origen, open(destino, "wb") as salida:
        shutil.copyfileobj(origen, salida)


def importar(tarea, proyecto, ruta):
    ruta_zip = Path(ruta.strip().strip('"'))
    if not ruta_zip.is_file() or ruta_zip.suffix != ".zip":
        raise ErrorUsuario("No se encuentra ese archivo .zip en este equipo")
    if shutil.which("ollama") is None:
        raise ErrorUsuario("Ollama no está instalado en este equipo (https://ollama.com)")

    with zipfile.ZipFile(ruta_zip) as paquete:
        nombres = paquete.namelist()
        if "modelo/modelo.json" not in nombres or "modelo/Modelfile" not in nombres:
            raise ErrorUsuario("Este .zip no es un paquete de modelo válido")
        informacion = json.loads(paquete.read("modelo/modelo.json"))
        ajustes = json.loads(paquete.read("proyecto/proyecto.json")) if "proyecto/proyecto.json" in nombres else {}

        for numero, miembro in enumerate(nombres, 1):
            tarea.comprobar()
            tarea.progreso(numero / len(nombres) * 90, "Extrayendo %s" % miembro)
            if miembro.endswith("/") or miembro == "LEEME.txt":
                continue
            if miembro.startswith("modelo/"):
                extraer(paquete, miembro, proyecto.modelo, miembro[len("modelo/"):])
            elif miembro.startswith("proyecto/md/"):
                extraer(paquete, miembro, proyecto.md, miembro[len("proyecto/md/"):])
            elif miembro == "proyecto/proyecto.db" and not proyecto.db.exists():
                extraer(paquete, miembro, proyecto.carpeta, "proyecto.db")   # no pisamos datos propios

    proyecto.guardar_ajustes({"tema": ajustes.get("tema", proyecto.tema), "modelo_afinado": informacion["nombre"]})
    tarea.progreso(95, "Creando el modelo «%s» en Ollama" % informacion["nombre"])
    tarea.ejecutar(["ollama", "create", informacion["nombre"], "-f", proyecto.modelo / "Modelfile"], cwd=proyecto.modelo)
    tarea.log("Modelo importado. Ya puedes elegir «%s» en el chat." % informacion["nombre"])
