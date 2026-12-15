# Orquesta todo el afinado (como el "003 afinar.py" de clase), pero con progreso en directo:
#   1. Prepara el dataset con las preguntas/respuestas del proyecto
#   2. Entrena un adaptador QLoRA y lo fusiona con el modelo base      (entrenar.py, usa la GPU)
#   3. Convierte el modelo a GGUF y lo cuantiza                         (llama.cpp)
#   4. Crea el modelo en Ollama                                         (si Ollama está instalado)
import datetime
import hashlib
import json
import os
import shutil
import sys
from pathlib import Path

from . import basedatos
from .rutas import PATRON_NOMBRE, RAIZ, ErrorUsuario
from .texto import slug

MODELOS = [
    "Qwen/Qwen2.5-0.5B-Instruct",
    "Qwen/Qwen2.5-1.5B-Instruct",
    "Qwen/Qwen2.5-3B-Instruct",
    "Qwen/Qwen2.5-7B-Instruct",
]
CUANTIZACIONES = ["Q4_K_M", "Q5_K_M", "Q8_0"]
PERFILES = {
    "rapido":      {"epochs": 1, "contexto": 512,  "rank": 8,  "acumulacion": 4,  "learning_rate": 2e-4},
    "equilibrado": {"epochs": 3, "contexto": 1024, "rank": 16, "acumulacion": 8,  "learning_rate": 1e-4},
    "calidad":     {"epochs": 5, "contexto": 2048, "rank": 32, "acumulacion": 16, "learning_rate": 5e-5},
}
MINIMO_EJEMPLOS = 10

LLAMA_CPP = RAIZ / "herramientas" / "llama.cpp"
ENTRENAR = Path(__file__).resolve().parent / "entrenar.py"

# Ollama no sabe qué formato de chat usa un GGUF suelto; los Qwen2.5 usan ChatML
MODELFILE = '''FROM ./{gguf}

TEMPLATE """{{{{ if .System }}}}<|im_start|>system
{{{{ .System }}}}<|im_end|>
{{{{ end }}}}{{{{ if .Prompt }}}}<|im_start|>user
{{{{ .Prompt }}}}<|im_end|>
{{{{ end }}}}<|im_start|>assistant
{{{{ .Response }}}}<|im_end|>
"""

PARAMETER stop "<|im_start|>"
PARAMETER stop "<|im_end|>"
PARAMETER temperature 0.2
PARAMETER top_p 0.9
PARAMETER num_ctx 4096

SYSTEM """{sistema}"""
'''


def resumen_dataset(proyecto):
    return len(basedatos.dataset_entrenamiento(proyecto))


# ---------- Etapa 1 y 2: dataset, entrenamiento y fusión ----------

def entrenar_y_fusionar(tarea, proyecto, modelo_hf, perfil, trabajo, base):
    registros = basedatos.dataset_entrenamiento(proyecto)
    if len(registros) < MINIMO_EJEMPLOS:
        raise ErrorUsuario("Hay %d preguntas y se necesitan al menos %d. Genera más en la pestaña «Preguntas y respuestas»."
                           % (len(registros), MINIMO_EJEMPLOS))
    # Si ya se entrenó con exactamente estos datos y ajustes (p. ej. falló un paso posterior), se reutiliza
    huella = hashlib.sha256(json.dumps([registros, modelo_hf, perfil], sort_keys=True).encode()).hexdigest()
    listo = trabajo / "fusionado" / ".listo"
    if listo.exists() and listo.read_text() == huella:
        tarea.log("Se reutiliza el entrenamiento anterior (mismos datos y ajustes).")
        tarea.progreso(75, "Entrenamiento ya hecho")
        return listo.parent
    shutil.rmtree(trabajo, ignore_errors=True)
    trabajo.mkdir(parents=True)
    dataset = trabajo / "dataset.jsonl"
    dataset.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in registros), encoding="utf-8")

    cfg = {
        "modelo_hf": modelo_hf, "modelo_base": str(base), "dataset": str(dataset), "perfil": perfil,
        "sistema": proyecto.prompt_sistema, "checkpoints": str(trabajo / "checkpoints"),
        "adaptador": str(trabajo / "adaptador"), "fusionado": str(trabajo / "fusionado"),
        "metricas": str(proyecto.modelo / "metricas.json"),
    }
    configuracion = trabajo / "configuracion.json"
    configuracion.write_text(json.dumps(cfg, indent=2), encoding="utf-8")

    def interpretar(linea):
        # Las líneas "@@{json}" de entrenar.py son avisos de progreso, no texto para el log
        if not linea.startswith("@@"):
            return False
        aviso = json.loads(linea[2:])
        if aviso["tipo"] == "progreso":
            tarea.progreso(aviso["pct"] * 0.75, aviso["msg"])      # esta parte ocupa el 75 % de la barra
        elif aviso["tipo"] == "metrica":
            tarea.metrica(paso=aviso["paso"], loss=aviso["loss"])
        return True

    tarea.log("Ejemplos de entrenamiento: %d" % len(registros))
    tarea.ejecutar([sys.executable, ENTRENAR, configuracion], al_recibir_linea=interpretar)
    listo.write_text(huella)
    return Path(cfg["fusionado"])


# ---------- Etapa 3: GGUF (llama.cpp) ----------

def buscar_herramienta(nombre, ayuda):
    # Busca el programa en el PATH y también junto al Python en uso (donde pip instala cmake)
    ruta = shutil.which(nombre) or shutil.which(nombre, path=str(Path(sys.executable).parent))
    if ruta is None:
        raise ErrorUsuario("Falta el programa «%s». %s" % (nombre, ayuda))
    return ruta


def preparar_llama_cpp(tarea):
    tarea.progreso(76, "Preparando llama.cpp (solo la primera vez)")
    ayuda = "Instálalo con: sudo apt install -y git cmake build-essential"
    git, cmake = buscar_herramienta("git", ayuda), buscar_herramienta("cmake", ayuda + " (o: pip install cmake)")
    buscar_herramienta("g++", ayuda)
    if not LLAMA_CPP.exists():
        LLAMA_CPP.parent.mkdir(parents=True, exist_ok=True)
        tarea.ejecutar([git, "clone", "--depth", "1", "https://github.com/ggml-org/llama.cpp.git", LLAMA_CPP])
    cuantizador = LLAMA_CPP / "build" / "bin" / "llama-quantize"
    if not cuantizador.exists():
        tarea.ejecutar([cmake, "-S", LLAMA_CPP, "-B", LLAMA_CPP / "build", "-DCMAKE_BUILD_TYPE=Release",
                        "-DGGML_CUDA=OFF", "-DLLAMA_CURL=OFF", "-DLLAMA_BUILD_TESTS=OFF"])
        tarea.ejecutar([cmake, "--build", LLAMA_CPP / "build", "--target", "llama-quantize", "-j", str(os.cpu_count() or 4)])
    # El conversor tiene sus propias dependencias: va en un entorno virtual aparte
    entorno = LLAMA_CPP / ".venv-convertir"
    python = entorno / "bin" / "python"
    listo = entorno / ".listo"      # marca: las dependencias se instalaron del todo
    if not listo.exists():
        tarea.ejecutar([sys.executable, "-m", "venv", entorno])
        peticiones = LLAMA_CPP / "requirements" / "requirements-convert_hf_to_gguf.txt"
        tarea.ejecutar([python, "-m", "pip", "install", "-r", peticiones])
        listo.touch()
    return cuantizador, python


def convertir_y_cuantizar(tarea, fusionado, gguf_final, cuantizacion):
    cuantizador, python = preparar_llama_cpp(tarea)
    gguf_f16 = gguf_final.with_suffix(".f16.gguf")
    tarea.progreso(80, "Convirtiendo a GGUF")
    tarea.ejecutar([python, LLAMA_CPP / "convert_hf_to_gguf.py", fusionado, "--outfile", gguf_f16, "--outtype", "f16"])
    tarea.comprobar()
    tarea.progreso(90, "Cuantizando a %s" % cuantizacion)
    tarea.ejecutar([cuantizador, gguf_f16, gguf_final, cuantizacion])
    gguf_f16.unlink()
    tarea.log("Modelo final: %s (%.2f GB)" % (gguf_final.name, gguf_final.stat().st_size / 1024 ** 3))


# ---------- Etapa 4: Ollama ----------

def escribir_modelfile(proyecto, gguf):
    modelfile = proyecto.modelo / "Modelfile"
    modelfile.write_text(MODELFILE.format(gguf=gguf.name, sistema=proyecto.prompt_sistema), encoding="utf-8")
    return modelfile


def crear_en_ollama(tarea, proyecto, nombre):
    if shutil.which("ollama") is None:
        tarea.log("Ollama no está instalado en este equipo: se omite. Importa el paquete en el equipo donde lo uses.")
        return
    tarea.progreso(97, "Creando el modelo «%s» en Ollama" % nombre)
    tarea.ejecutar(["ollama", "create", nombre, "-f", proyecto.modelo / "Modelfile"], cwd=proyecto.modelo)


def ejecutar(tarea, proyecto, modelo_hf="Qwen/Qwen2.5-1.5B-Instruct", perfil="equilibrado",
             cuantizacion="Q4_K_M", nombre=""):
    if modelo_hf not in MODELOS or perfil not in PERFILES or cuantizacion not in CUANTIZACIONES:
        raise ErrorUsuario("Modelo, perfil o cuantización no válidos")
    nombre = nombre.strip() or proyecto.nombre + "-ft"
    if not PATRON_NOMBRE.fullmatch(nombre):
        raise ErrorUsuario("Nombre del modelo no válido: minúsculas, números y guiones")

    proyecto.modelo.mkdir(parents=True, exist_ok=True)
    trabajo = proyecto.modelo / "trabajo"
    base = proyecto.modelo / ("base-" + slug(modelo_hf))     # el modelo descargado se reutiliza entre afinados
    gguf_final = proyecto.modelo / (nombre + ".gguf")

    fusionado = entrenar_y_fusionar(tarea, proyecto, modelo_hf, PERFILES[perfil], trabajo, base)
    tarea.comprobar()
    convertir_y_cuantizar(tarea, fusionado, gguf_final, cuantizacion)
    escribir_modelfile(proyecto, gguf_final)
    crear_en_ollama(tarea, proyecto, nombre)

    shutil.rmtree(trabajo / "fusionado", ignore_errors=True)       # ocupa mucho y ya no hace falta
    shutil.rmtree(trabajo / "checkpoints", ignore_errors=True)
    informacion = {"nombre": nombre, "gguf": gguf_final.name, "base": modelo_hf, "perfil": perfil,
                   "cuantizacion": cuantizacion, "fecha": datetime.datetime.now().isoformat(timespec="seconds")}
    (proyecto.modelo / "modelo.json").write_text(json.dumps(informacion, indent=2), encoding="utf-8")
    proyecto.guardar_ajustes({"modelo_afinado": nombre})
    tarea.log("Afinado terminado. Modelo disponible: %s" % nombre)
