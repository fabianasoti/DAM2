# Configuración compartida y carpetas de cada proyecto.
# Un "proyecto" es un tema (por ejemplo, harry-potter) con todos sus datos en datos/<proyecto>/
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent

with open(RAIZ / "config.json", encoding="utf-8") as archivo:
    CONFIG = json.load(archivo)

DATOS = RAIZ / CONFIG["carpeta_datos"]

PATRON_NOMBRE = re.compile(r"[a-z0-9][a-z0-9_-]{0,39}")


class ErrorUsuario(Exception):
    """Error con un mensaje pensado para enseñarse tal cual al usuario."""


class Proyecto:
    def __init__(self, nombre):
        if not isinstance(nombre, str) or not PATRON_NOMBRE.fullmatch(nombre):
            raise ErrorUsuario("Nombre de proyecto no válido: usa minúsculas, números, guiones (máx. 40)")
        self.nombre = nombre
        self.carpeta = DATOS / nombre
        self.md = self.carpeta / "md"                      # documentos de conocimiento
        self.db = self.carpeta / "proyecto.db"             # preguntas/respuestas y valoraciones
        self.chroma = self.carpeta / "chroma"              # índice del RAG
        self.modelo = self.carpeta / "modelo"              # resultado del afinado
        self.exportaciones = self.carpeta / "exportaciones"
        self.ajustes = self.carpeta / "proyecto.json"

    def existe(self):
        return self.ajustes.exists()

    def exigir(self):
        if not self.existe():
            raise ErrorUsuario("El proyecto '%s' no existe" % self.nombre)
        return self

    def crear(self, tema):
        tema = (tema or "").strip()
        if not tema:
            raise ErrorUsuario("Indica el tema del proyecto (por ejemplo: el universo de Harry Potter)")
        if self.existe():
            raise ErrorUsuario("Ya existe un proyecto con ese nombre")
        for carpeta in (self.md, self.modelo, self.exportaciones):
            carpeta.mkdir(parents=True, exist_ok=True)
        self.guardar_ajustes({"tema": tema})

    # ---- ajustes del proyecto (tema, nombre del modelo afinado...) ----
    def ajustes_actuales(self):
        if not self.ajustes.exists():
            return {}
        return json.loads(self.ajustes.read_text(encoding="utf-8"))

    def guardar_ajustes(self, nuevos):
        datos = self.ajustes_actuales()
        datos.update(nuevos)
        self.ajustes.write_text(json.dumps(datos, ensure_ascii=False, indent=2), encoding="utf-8")

    @property
    def tema(self):
        return self.ajustes_actuales().get("tema", self.nombre)

    @property
    def prompt_sistema(self):
        # Mismo mensaje de sistema en el entrenamiento y en el Modelfile
        return ("Eres un asistente experto en %s. Responde en español de forma precisa y clara. "
                "Si no conoces algo, dilo sin inventar datos." % self.tema)


def listar_proyectos():
    if not DATOS.exists():
        return []
    return sorted(p.name for p in DATOS.iterdir() if (p / "proyecto.json").exists())
