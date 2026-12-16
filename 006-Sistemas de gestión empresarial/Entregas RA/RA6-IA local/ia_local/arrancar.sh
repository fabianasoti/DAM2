#!/usr/bin/env bash
# Arranca la aplicación de IA local (scrap, preguntas, RAG, chat...) con un solo comando.
# Uso: ./arrancar.sh        Para parar: Ctrl+C
cd "$(dirname "$(readlink -f "$0")")" || exit 1

PUERTO=$(python3 -c "import json;print(json.load(open('config.json'))['puerto'])")
OLLAMA=$(python3 -c "import json;print(json.load(open('config.json'))['ollama'])")

# Entorno virtual con las dependencias (la primera vez tarda)
if [ ! -x .venv/bin/python ]; then
  echo ">> Creando entorno virtual e instalando dependencias (primera vez, tarda unos minutos)..."
  python3 -m venv .venv && .venv/bin/pip install -q -r requirements.txt || exit 1
fi

if (echo > /dev/tcp/127.0.0.1/$PUERTO) 2>/dev/null; then
  echo "!! El puerto $PUERTO ya está en uso (¿ya tienes la aplicación abierta?)."; exit 1
fi

# Ollama: primero en local; si no, en Windows (en WSL con red NAT es la puerta de enlace)
if ! curl -s -m 3 "$OLLAMA" >/dev/null; then
  WINDOWS=$(ip route | awk '/default/{print $3; exit}')
  OLLAMA="http://$WINDOWS:11434"
  if ! curl -s -m 3 "$OLLAMA" >/dev/null; then
    echo "!! No veo Ollama ni en 127.0.0.1 ni en $OLLAMA."
    echo "   Inícialo en Windows (y revisa OLLAMA_HOST=0.0.0.0 y la regla del firewall)."
    exit 1
  fi
fi
export OLLAMA_URL="$OLLAMA"
echo ">> Ollama encontrado en $OLLAMA"

# Modelos que usa la aplicación
for modelo in $(python3 -c "import json;c=json.load(open('config.json'));print(c['modelo_qa'],c['modelo_embeddings'])"); do
  curl -s -m 5 "$OLLAMA/api/tags" | grep -q "\"$modelo" || echo "!! Falta el modelo '$modelo'. En PowerShell: ollama pull $modelo"
done

echo ">> Abre http://127.0.0.1:$PUERTO en el navegador. Ctrl+C para parar."
exec .venv/bin/python servidor.py
