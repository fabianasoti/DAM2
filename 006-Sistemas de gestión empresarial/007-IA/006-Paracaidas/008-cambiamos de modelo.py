import pyautogui
import requests
import base64
import io
from PIL import ImageDraw

MODELO = "qwen2.5vl:3b"

captura = pyautogui.screenshot().convert("RGB")
ancho, alto = captura.size

TAMANO = 80
PASO = 40

def reconocer(recorte):

    # Ampliamos la imagen para facilitar el reconocimiento
    recorte = recorte.resize((320, 320))

    buffer = io.BytesIO()
    recorte.save(buffer, format="PNG")

    imagen = base64.b64encode(
        buffer.getvalue()
    ).decode("utf-8")

    respuesta = requests.post(
        "http://localhost:11434/api/generate",
        json={
            "model": MODELO,
            "prompt": """
Does this image contain the Google Chrome logo?

The logo is circular, with red, green and yellow
sections and a blue center.

Answer exclusively YES or NO.
            """,
            "images": [imagen],
            "stream": False,
            "keep_alive": "10m",
            "options": {
                "temperature": 0,
                "num_ctx": 4096,
                "num_predict": 16
            }
        },
        timeout=120
    )

    respuesta.raise_for_status()

    texto = respuesta.json().get("response", "")
    texto = texto.strip().upper()

    print("Respuesta:", repr(texto))

    return texto.rstrip(".!") == "YES"


# Recorremos el dock izquierdo
encontrado = False

for y in range(0, alto, PASO):

    x1 = 0
    y1 = y
    x2 = min(TAMANO, ancho)
    y2 = min(y + TAMANO, alto)

    recorte = captura.crop((x1, y1, x2, y2))

    print(f"Analizando región: {x1}, {y1}, {x2}, {y2}")

    if reconocer(recorte):

        x = (x1 + x2) // 2
        y = (y1 + y2) // 2

        print(f"Posible icono encontrado: {x}, {y}")

        dibujo = ImageDraw.Draw(captura)

        dibujo.rectangle(
            (x1, y1, x2, y2),
            outline="red",
            width=4
        )

        captura.save(
            "/home/josevicente/Escritorio/deteccion.png"
        )

        pantalla_ancho, pantalla_alto = pyautogui.size()

        pyautogui.moveTo(
            int(x * pantalla_ancho / ancho),
            int(y * pantalla_alto / alto),
            duration=20
        )

        encontrado = True
        break

if not encontrado:
    print("No se ha encontrado Google Chrome")
