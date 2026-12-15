# Descarga páginas de una wiki (MediaWiki / Fandom) y las guarda como Markdown.
#
# Se usa la API oficial de MediaWiki (api.php) en lugar de recorrer el HTML de la web:
# es lo que la propia wiki ofrece para programas, y devuelve cada página de forma ordenada.
# Se hace una pausa entre peticiones para no saturar el servidor.
import time
from urllib.parse import quote, unquote, urlparse

import requests
from bs4 import BeautifulSoup

from .rutas import ErrorUsuario
from .texto import slug

USER_AGENT = "RA6-IA-local/1.0 (proyecto educativo de clase)"
PAUSA = 0.5                  # segundos entre peticiones
MINIMO_CARACTERES = 400      # las páginas más cortas (esbozos) no aportan conocimiento
SECCIONES_IGNORADAS = {"referencias", "notas y referencias", "enlaces externos", "véase también",
                       "notas", "galería", "apariciones"}
BASURA = ("script", "style", "sup.reference", ".mw-editsection", "#toc", ".toc", ".navbox",
          ".noprint", "figure", ".gallery", ".wikia-gallery", ".reference", "img")


# ---------- Dirección de la wiki ----------

def analizar_url(url):
    # "https://harrypotter.fandom.com/es/wiki/Poción" -> ("https://harrypotter.fandom.com/es", "Poción")
    partes = urlparse(url.strip())
    if partes.scheme not in ("http", "https") or not partes.netloc:
        raise ErrorUsuario("La dirección no es válida (debe empezar por http:// o https://)")
    ruta = unquote(partes.path)
    if "/wiki/" in ruta:
        prefijo, titulo = ruta.split("/wiki/", 1)
    else:
        prefijo, titulo = ruta.rstrip("/"), ""
    return "%s://%s%s" % (partes.scheme, partes.netloc, prefijo), titulo.replace("_", " ")


class PaginaNoExiste(ErrorUsuario):
    pass


def llamar_api(sesion, base, **parametros):
    parametros.update(format="json", formatversion="2")
    try:
        respuesta = sesion.get(base + "/api.php", params=parametros, timeout=30)
        respuesta.raise_for_status()
        datos = respuesta.json()
    except (requests.RequestException, ValueError):
        raise ErrorUsuario("No se pudo usar la API de la wiki en %s/api.php" % base)
    if datos.get("error", {}).get("code") == "missingtitle":
        raise PaginaNoExiste("La página no existe en la wiki")
    if "error" in datos:
        raise ErrorUsuario("La wiki respondió: %s" % datos["error"].get("info", "error desconocido"))
    time.sleep(PAUSA)
    return datos


def listar_titulos(sesion, base, modo, categoria, maximo):
    # Devuelve los títulos de las páginas a descargar, como mucho `maximo`
    if modo == "categoria":
        if not categoria.strip():
            raise ErrorUsuario("Indica el nombre de la categoría (por ejemplo: Pociones)")
        consulta = {"action": "query", "list": "categorymembers", "cmtitle": "Category:" + categoria.strip(),
                    "cmnamespace": 0, "cmtype": "page"}
        lista, limite = "categorymembers", "cmlimit"
    else:
        consulta = {"action": "query", "list": "allpages", "apnamespace": 0, "apfilterredir": "nonredirects"}
        lista, limite = "allpages", "aplimit"

    titulos, continuar = [], {}
    while len(titulos) < maximo:
        datos = llamar_api(sesion, base, **consulta, **{limite: min(500, maximo - len(titulos))}, **continuar)
        titulos += [pagina["title"] for pagina in datos["query"][lista]]
        if "continue" not in datos:
            break
        continuar = datos["continue"]
    if not titulos:
        raise ErrorUsuario("No se ha encontrado ninguna página (¿la categoría existe?)")
    return titulos[:maximo]


# ---------- HTML -> Markdown ----------

def _texto(elemento):
    return " ".join(elemento.get_text(" ", strip=True).split())


def _dentro_de(elemento, etiquetas):
    return elemento.find_parent(etiquetas) is not None


def _infobox(sopa):
    # La ficha lateral (nacimiento, profesión...) contiene datos muy útiles: la pasamos a "Etiqueta: valor"
    lineas = []
    for ficha in sopa.select("aside.portable-infobox"):
        for dato in ficha.select(".pi-data"):
            etiqueta, valor = dato.select_one(".pi-data-label"), dato.select_one(".pi-data-value")
            if etiqueta and valor and _texto(valor):
                lineas.append("- %s: %s" % (_texto(etiqueta), _texto(valor)))
        ficha.decompose()
    return lineas


def html_a_markdown(html):
    sopa = BeautifulSoup(html, "html.parser")
    for selector in BASURA:
        for elemento in sopa.select(selector):
            elemento.decompose()

    ficha = _infobox(sopa)
    lineas, ignorando = [], False

    for elemento in sopa.find_all(["h2", "h3", "h4", "p", "ul", "ol", "table"]):
        if _dentro_de(elemento, ["ul", "ol", "table", "li"]):
            continue    # ya se incluye dentro de su lista o tabla
        texto = _texto(elemento)
        if not texto:
            continue
        if elemento.name in ("h2", "h3", "h4"):
            if elemento.name == "h2":
                ignorando = texto.lower() in SECCIONES_IGNORADAS
            if not ignorando:
                lineas.append("%s %s" % ("#" * int(elemento.name[1]), texto))
        elif ignorando:
            continue
        elif elemento.name in ("ul", "ol"):
            lineas += ["- " + _texto(item) for item in elemento.find_all("li") if _texto(item)]
        elif elemento.name == "table":
            for fila in elemento.find_all("tr"):
                celdas = [_texto(c) for c in fila.find_all(["th", "td"]) if _texto(c)]
                if celdas:
                    lineas.append("- " + " | ".join(celdas))
        else:
            lineas.append(texto)

    return "\n\n".join(([("\n".join(ficha))] if ficha else []) + lineas)


# ---------- Descarga ----------

def descargar_pagina(sesion, base, titulo):
    # Devuelve (título real, markdown) o None si la página no existe
    try:
        datos = llamar_api(sesion, base, action="parse", page=titulo, prop="text", redirects=1,
                           disableeditsection=1, disabletoc=1)
    except PaginaNoExiste:
        return None
    titulo_real = datos["parse"]["title"]
    return titulo_real, html_a_markdown(datos["parse"]["text"])


def descargar_web_suelta(sesion, url):
    # Plan B para webs que no son una wiki: guarda el texto de una sola página
    try:
        respuesta = sesion.get(url, timeout=30)
        respuesta.raise_for_status()
    except requests.RequestException as error:
        raise ErrorUsuario("No se pudo descargar la página (%s). Algunas webs bloquean a los programas." % error)
    sopa = BeautifulSoup(respuesta.text, "html.parser")
    titulo = _texto(sopa.title) if sopa.title else urlparse(url).netloc
    cuerpo = sopa.select_one("article") or sopa.select_one("main") or sopa.body
    return titulo, html_a_markdown(str(cuerpo))


def guardar_md(proyecto, titulo, url, contenido):
    proyecto.md.mkdir(parents=True, exist_ok=True)
    texto = "# %s\n\nFuente: %s\n\n%s\n" % (titulo, url, contenido)
    (proyecto.md / (slug(titulo) + ".md")).write_text(texto, encoding="utf-8")


def guardar_una_pagina(tarea, proyecto, sesion, url, base, titulo):
    resultado = None
    if titulo:
        try:
            resultado = descargar_pagina(sesion, base, titulo)
        except ErrorUsuario:
            tarea.log("No se pudo usar la API de la wiki; se descarga la página web tal cual.")
        else:
            if resultado is None:
                raise ErrorUsuario("Esa página no existe en la wiki")
    if resultado is None:
        resultado = descargar_web_suelta(sesion, url)
    titulo_real, contenido = resultado
    guardar_md(proyecto, titulo_real, url, contenido)
    tarea.log("Guardada la página: %s" % titulo_real)


def ejecutar(tarea, proyecto, url, modo="pagina", categoria="", maximo=30):
    # modo: "pagina" (solo la de la dirección), "categoria" (las páginas de una categoría) o "wiki" (las primeras N)
    if modo not in ("pagina", "categoria", "wiki"):
        raise ErrorUsuario("Modo no válido")
    maximo = max(1, min(int(maximo), 5000))
    base, titulo_inicial = analizar_url(url)
    sesion = requests.Session()
    sesion.headers["User-Agent"] = USER_AGENT

    if modo == "pagina":
        tarea.progreso(10, "Descargando la página...")
        guardar_una_pagina(tarea, proyecto, sesion, url, base, titulo_inicial)
        return

    tarea.progreso(0, "Consultando la wiki...")
    titulos = listar_titulos(sesion, base, modo, categoria, maximo)
    tarea.log("%d páginas para descargar (pausa de %.1f s entre peticiones)" % (len(titulos), PAUSA))
    guardadas = 0
    for numero, titulo in enumerate(titulos, 1):
        tarea.comprobar()
        tarea.progreso((numero - 1) / len(titulos) * 100, "Descargando %d/%d: %s" % (numero, len(titulos), titulo))
        resultado = descargar_pagina(sesion, base, titulo)
        if resultado is None:
            continue
        titulo_real, contenido = resultado
        if len(contenido) < MINIMO_CARACTERES:
            tarea.log("Omitida (muy corta): %s" % titulo_real)
            continue
        guardar_md(proyecto, titulo_real, "%s/wiki/%s" % (base, quote(titulo_real.replace(" ", "_"))), contenido)
        guardadas += 1

    tarea.log("Guardadas %d páginas en %s" % (guardadas, proyecto.md))
    if guardadas == 0:
        raise ErrorUsuario("No se guardó ninguna página (todas eran demasiado cortas o no existen)")
