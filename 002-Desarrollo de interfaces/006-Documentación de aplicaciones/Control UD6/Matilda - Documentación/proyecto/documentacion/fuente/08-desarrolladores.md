---
descripcion: Arquitectura, herramientas de documentación y cómo mantener Matilda.
---
# Para quien mantiene el proyecto

## Herramientas de documentación y por qué

| Necesidad | Herramienta | Por qué |
|---|---|---|
| Documentación del código (API) | **JSDoc** | Genera HTML navegable desde los comentarios `/** */` que ya están junto al código, así que no se queda anticuada. Es el estándar de JavaScript. |
| Manual y ayuda | **Markdown** + un generador propio con la librería **marked** | Una sola fuente de texto, fácil de editar y de versionar, que genera varios formatos. Se descartaron MkDocs y Docusaurus para no añadir Python ni React a un proyecto que no los usa, y porque la ayuda dentro de la aplicación necesitaba salir de los mismos archivos. |
| Formatos | HTML navegable, manual en una sola página, PDF y ayuda dentro de la aplicación | Todos salen de `documentacion/fuente/`. |
| Publicación | **GitHub Actions** + **GitHub Pages** | La ayuda se regenera y se publica al subir cambios (ver más abajo). |
| API con OpenAPI | No aplica | Matilda no tiene API: todo ocurre en el navegador. |

## Aspecto

Colores, letras, bordes y sombras salen de un solo archivo, `css/001-tokens.css`. La paleta es botánica (crema, bosque, salvia, lavanda y rosa empolvado) con Instrument Serif para los títulos y DM Sans para el texto. Para cambiar un color o una letra, se cambia ahí. La ayuda navegable usa la misma paleta en `documentacion/plantilla/estilo.css`.

## Estructura del proyecto

| Carpeta | Contenido |
|---|---|
| `index.html`, `css/`, `js/` | La aplicación. |
| `componentes/` | Los cinco componentes web `mt-*` (temporizador, anillo, racha, insignia y kanban). |
| `informes/` | El generador de informes «Pliego». |
| `lib/` | pdfmake, Chart.js y SheetJS, con sus licencias. |
| `documentacion/` | Fuente Markdown, generador y plantillas de la ayuda. |
| `ayuda/` | La ayuda generada (no se edita a mano). |
| `pruebas/`, `pruebas.html` | Pruebas unitarias. |

## Cómo está conectada la ayuda con la aplicación

- **Ayuda de pantalla:** cada pantalla tiene un archivo `documentacion/fuente/contextual/<pantalla>.md`. El nombre coincide con el `data-vista` de `index.html`. El botón **?** y <kbd>F1</kbd> muestran ese texto.
- **Ayuda de campo:** se añade `data-ayuda="clave"` a la etiqueta del campo en `index.html` y una entrada `## clave` en `documentacion/fuente/campos.md`.
- **Tutoriales interactivos:** están en `js/013-tutorial.js` (objeto `TUTORIALES`). Cada paso dice qué elemento iluminar y qué decir.
- **Comprobación:** `npm run comprobar` verifica que cada pantalla y cada campo tienen ayuda, que los tutoriales apuntan a elementos que existen y que el diccionario de datos recoge todos los campos del almacenamiento.

## Generar la documentación

```bash
cd documentacion
npm install
npm run docs        # ayuda navegable, manual, ayuda de la app y API del código
npm run comprobar   # verifica que la documentación y la aplicación coinciden
```

El generador se detiene si hay un enlace roto, una imagen sin texto alternativo o un salto en los encabezados.

### El manual en PDF

El PDF sale de `ayuda/manual.html` con la impresión de Chrome:

```bash
chrome --headless --print-to-pdf=ayuda/manual.pdf --no-pdf-header-footer ayuda/manual.html
```

### Publicar con GitHub Actions

El archivo `documentacion/github-actions/documentacion.yml` es un flujo de trabajo listo para usar. Para activarlo, cópialo a `.github/workflows/` en la raíz del repositorio y activa GitHub Pages (Settings → Pages → Source: GitHub Actions). Cada cambio en `documentacion/` genera y publica la ayuda.

## Documentación del código

La referencia de funciones, clases y módulos está en la [documentación del código](api/index.html), generada con JSDoc.

## Pruebas

| Qué | Cómo |
|---|---|
| Pruebas unitarias (componentes e informes) | Abrir `pruebas.html` |
| Las mismas en Node | `node preparacion/001-ejecutar-pruebas.mjs <carpeta con jsdom y xlsx>` |
| Documentación | `npm run comprobar` |
