#!/usr/bin/env bash
# Arranca todo el chat con una sola terminal: servidor, IA y página web.
# Uso:
#   ./arrancar.sh              IA real con Ollama
#   ./arrancar.sh --simulada   IA de mentira (sin Ollama)
# Para parar todo: Ctrl+C
cd "$(dirname "$(readlink -f "$0")")" || exit 1

PUERTO_WEB=8080
PUERTO_WS=$(python3 -c "import json;print(json.load(open('configuracion.json'))['puerto'])")
OLLAMA=$(python3 -c "import json;print(json.load(open('configuracion.json'))['ollama'])")

# Entorno virtual con websockets (se crea la primera vez)
if [ ! -x .venv/bin/python ]; then
  echo ">> Creando entorno virtual e instalando websockets..."
  python3 -m venv .venv && .venv/bin/pip install -q websockets || exit 1
fi

# Avisos útiles antes de empezar
for p in "$PUERTO_WEB" "$PUERTO_WS"; do
  if (echo > /dev/tcp/127.0.0.1/$p) 2>/dev/null; then
    echo "!! El puerto $p ya está en uso (¿tienes ya algo arrancado?). Ciérralo y vuelve a probar."
    exit 1
  fi
done
if [ "$1" != "--simulada" ]; then
  if ! curl -s -m 3 "$OLLAMA" >/dev/null; then
    # En WSL con red NAT, Windows es la puerta de enlace (su IP puede cambiar al reiniciar)
    WINDOWS=$(ip route | awk '/default/{print $3; exit}')
    OLLAMA="http://$WINDOWS:11434"
    if ! curl -s -m 3 "$OLLAMA" >/dev/null; then
      echo "!! No veo Ollama ni en 127.0.0.1 ni en $OLLAMA."
      echo "   Revisa que Ollama esté iniciado en Windows y que escuche en toda la red (OLLAMA_HOST=0.0.0.0)."
      echo "   Para probar sin Ollama: ./arrancar.sh --simulada"
      exit 1
    fi
  fi
  export OLLAMA_URL="$OLLAMA"
  echo ">> Ollama encontrado en $OLLAMA"
fi

PIDS=()
parar() {
  echo; echo ">> Parando todo..."
  kill "${PIDS[@]}" 2>/dev/null
  wait 2>/dev/null
  exit 0
}
trap parar INT TERM

.venv/bin/python servidor.py & PIDS+=($!)
sleep 1
.venv/bin/python ia.py "$@" & PIDS+=($!)
python3 -m http.server "$PUERTO_WEB" >/dev/null 2>&1 & PIDS+=($!)

echo
echo ">> Listo. Abre http://localhost:$PUERTO_WEB en el navegador. Ctrl+C para parar."
wait
