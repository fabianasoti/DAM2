# Exporta las preguntas/respuestas de un proyecto (las aprobadas con 👍 y las correcciones del chat)
# a un archivo .jsonl, para entrenar en otro sitio (por ejemplo Google Colab).
# Uso:  .venv/bin/python exportar_dataset.py harry-potter
import json
import sys

from nucleo import basedatos
from nucleo.rutas import Proyecto

nombre = sys.argv[1] if len(sys.argv) > 1 else "harry-potter"
proyecto = Proyecto(nombre).exigir()
registros = basedatos.dataset_entrenamiento(proyecto)
destino = proyecto.carpeta / "dataset.jsonl"
destino.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in registros), encoding="utf-8")
print("%d ejemplos guardados en %s" % (len(registros), destino))
print("Sistema (system prompt) del proyecto:", proyecto.prompt_sistema)
