"""Genera el libro de ejemplo (texto propio). Uso: python3 001-crear-libro-ejemplo.py"""
import zipfile
from pathlib import Path

CAPITULOS = [
    ("Antes de empezar", [
        "Este libro es corto a propósito. Sirve para probar el lector y, de paso, para pensar un momento en cómo leemos en una pantalla.",
        "Puedes pasar de página con las flechas del teclado, con los botones de los lados o deslizando el dedo. Si prefieres bajar como en una web, cambia a lectura con desplazamiento en el menú Ver.",
        "Nada de lo que hagas aquí estropea el libro. Los ajustes cambian cómo se ve, nunca lo que dice."]),
    ("La letra y el espacio", [
        "No hay una letra perfecta. Hay una letra que hoy, con esta luz y estos ojos, te cansa menos que las demás.",
        "El tamaño importa, pero no está solo. Un texto grande con las líneas apretadas puede leerse peor que uno mediano con aire entre ellas.",
        "La longitud de la línea también cuenta. Cuando es muy larga, la vista se pierde al volver al principio. Cuando es muy corta, los saltos se vuelven continuos. Una columna de unas sesenta o setenta letras suele ser cómoda.",
        "Algunas personas leen mejor con más espacio entre letras y palabras. Otras no notan diferencia. Por eso se puede ajustar en lugar de decidirlo por todas."]),
    ("La luz y el color", [
        "De día, un fondo claro con texto oscuro se lee sin esfuerzo. De noche, esa misma pantalla puede parecer una lámpara.",
        "El contraste es la diferencia de luminosidad entre el texto y el fondo. Las pautas de accesibilidad piden al menos cuatro y medio a uno para el texto normal.",
        "Un contraste enorme no siempre es lo más agradable. Por eso existen temas intermedios, como el sepia o el gris, que siguen cumpliendo la medida sin deslumbrar.",
        "Si eliges tus propios colores, el lector calcula el contraste y te avisa cuando va a costar leer."]),
    ("No perder el hilo", [
        "Interrumpimos la lectura muchas veces. Lo importante es poder volver sin buscar.",
        "El lector recuerda por dónde ibas en cada libro. Además puedes dejar marcadores en las páginas a las que quieras regresar.",
        "La barra de abajo representa el libro entero. Arrástrala para saltar a cualquier punto y fíjate en el tiempo que te queda.",
        "Si recuerdas una frase pero no dónde estaba, el buscador la encuentra aunque la escribas sin tildes."]),
    ("Para terminar", [
        "Un buen lector se nota poco. Deja que el texto ocupe el centro y se aparta.",
        "Si algo de esta aplicación te ha obligado a pensar en la aplicación en lugar de en lo que leías, ese es justo el detalle que conviene cambiar.",
        "Gracias por leer hasta aquí."]),
]
XHTML = '<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="es"><head><title>{t}</title></head><body>{c}</body></html>'
PORTADA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600"><rect width="400" height="600" fill="#2b2d31"/><rect x="30" y="30" width="340" height="540" fill="none" stroke="#e8e8e6" stroke-width="2"/><g fill="#e8e8e6" font-family="Georgia, serif" text-anchor="middle"><text x="200" y="250" font-size="48">Leer</text><text x="200" y="310" font-size="48">a gusto</text><text x="200" y="500" font-size="20">Fabiana Sotillo</text></g></svg>'

destino = Path(__file__).resolve().parent.parent / "proyecto" / "libros" / "001-guia.epub"
with zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("mimetype", "application/epub+zip", zipfile.ZIP_STORED)
    z.writestr("META-INF/container.xml", '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/libro.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
    items, orden, indice = [], [], []
    for n, (titulo, parrafos) in enumerate(CAPITULOS, 1):
        cuerpo = f'<h1 id="inicio">{titulo}</h1>' + "".join(f"<p>{p}</p>" for p in parrafos)
        if n == 1:
            cuerpo = '<img src="portada.svg" alt="Portada: Leer a gusto"/>' + cuerpo
        if n == len(CAPITULOS):
            cuerpo += '<p><a href="c1.xhtml#inicio">Volver al principio</a></p>'
        z.writestr(f"OEBPS/c{n}.xhtml", XHTML.format(t=titulo, c=cuerpo))
        items.append(f'<item id="c{n}" href="c{n}.xhtml" media-type="application/xhtml+xml"/>')
        orden.append(f'<itemref idref="c{n}"/>')
        indice.append(f'<li><a href="c{n}.xhtml">{titulo}</a></li>')
    z.writestr("OEBPS/portada.svg", PORTADA)
    z.writestr("OEBPS/nav.xhtml", XHTML.format(t="Índice", c=f'<nav epub:type="toc"><ol>{"".join(indice)}</ol></nav>'))
    z.writestr("OEBPS/libro.opf", '<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">ready-guia</dc:identifier><dc:title>Leer a gusto</dc:title><dc:creator>Fabiana Sotillo</dc:creator><dc:language>es</dc:language><meta property="dcterms:modified">2026-11-30T00:00:00Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="portada" href="portada.svg" media-type="image/svg+xml" properties="cover-image"/>' + "".join(items) + "</manifest><spine>" + "".join(orden) + "</spine></package>")
print("Creado", destino)
