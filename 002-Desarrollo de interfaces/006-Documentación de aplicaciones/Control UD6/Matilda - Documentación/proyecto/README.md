# Matilda · Documentación

Matilda es un espacio para organizar proyectos, trabajos y estudios (tareas, agenda, apuntes, tiempo de concentración e informes).
Esta versión añade **un sistema de ayuda integrado y la documentación completa** de la aplicación.

## Ver la ayuda
```bash
php -S localhost:8000
```
- La aplicación: `http://localhost:8000` (botón **?** o tecla <kbd>F1</kbd> para la ayuda de la pantalla).
- La ayuda navegable: `http://localhost:8000/ayuda/`
- El manual completo en una página: `ayuda/manual.html`, y en PDF: `ayuda/manual.pdf`
- La documentación del código: `ayuda/api/index.html`

Para tener datos con los que probar: **Ajustes → Cargar datos de ejemplo**.

## Qué documentación hay
| Documento | Para quién | Fuente |
|---|---|---|
| Guía rápida | quien empieza | `documentacion/fuente/01-inicio.md` |
| Manual de usuario | quien usa la aplicación | `02-manual-usuario.md` |
| Guía de referencia | quien necesita el detalle exacto | `03-referencia.md` |
| Tutorial | quien quiere un ejemplo completo | `04-tutorial.md` |
| Cómo se guardan los datos | quien administra o mantiene | `05-datos.md` |
| Instalación, configuración y administración | quien la instala | `06-instalacion.md` |
| Preguntas frecuentes | todos | `07-preguntas-frecuentes.md` |
| Para quien mantiene el proyecto | quien programa | `08-desarrolladores.md` |
| Documentación del código | quien programa | comentarios JSDoc en `js/`, `informes/` y `componentes/` |

## Dónde está cada criterio de la UD6
| # | Criterio | Dónde |
|---|---|---|
| 1 | Sistema de generación de ayudas y por qué | **Markdown + un generador propio con `marked`** (`documentacion/generar.mjs`) para el manual y la ayuda, y **JSDoc** para el código. Por qué se eligieron: tabla «Herramientas de documentación y por qué» en `fuente/08-desarrolladores.md` |
| 2 | Formato habitual, con índice y enlaces | HTML navegable en `ayuda/` con menú de apartados, índice de cada página («En esta página»), enlaces entre apartados y anterior/siguiente. También PDF |
| 3 | Ayuda sensible al contexto | Botón **?** y <kbd>F1</kbd> abren la ayuda de la pantalla (8 pantallas); un **?** pequeño explica 18 campos; <kbd>F1</kbd> sobre un campo muestra su explicación (`js/012-ayuda.js`) |
| 4 | Información persistente | `fuente/05-datos.md`: dónde se guarda, diccionario de datos campo a campo, diagrama de relaciones y reglas de integridad |
| 5 | Manual de usuario y guía de referencia | `02-manual-usuario.md` (con 14 capturas y lenguaje claro) y `03-referencia.md` (pantallas, opciones y atajos) |
| 6 | Instalación, configuración y administración | `06-instalacion.md`: requisitos, cuatro formas de instalar, configuración, copias, usuarios, actualización y resolución de problemas |
| 7 | Tutorial | `04-tutorial.md`: seis pasos numerados con capturas y el resultado esperado de cada uno |

## Por qué estas herramientas
- **Markdown + un generador propio con `marked`** (manual y ayuda): una sola fuente de texto, fácil de editar y de versionar, que genera varios formatos y la ayuda de dentro de la aplicación. Se descartaron MkDocs y Docusaurus para no añadir Python ni React a un proyecto que no los usa.
- **JSDoc** (código): saca la documentación de los comentarios que ya están junto al código, así que no se queda anticuada. Es el estándar en JavaScript.
- **GitHub Actions y Pages** (publicación): regeneran y publican la ayuda al subir cambios.
- **OpenAPI:** no aplica, Matilda no tiene API.

## Para subir nota
- **Buscador** en la ayuda (escribe en la barra superior o pulsa <kbd>/</kbd>).
- **Guía rápida** y **preguntas frecuentes**.
- **Tutoriales interactivos dentro de la aplicación**: «Primeros pasos» y «Tu primer informe» iluminan cada parte de la pantalla (se abren desde el **?**).
- **Una sola fuente** (Markdown) que genera varios formatos: HTML navegable, manual en una página, PDF, ayuda dentro de la aplicación e índice del buscador.
- **Documentación accesible:** encabezados jerarquizados (el generador se detiene si se salta un nivel), texto alternativo en todas las imágenes, contraste mínimo de 4,5:1 (comprobado), tablas desplazables y navegación con teclado.
- **Publicación automática:** `documentacion/github-actions/documentacion.yml` genera y publica la ayuda con GitHub Actions y GitHub Pages (preparado; hay que copiarlo a `.github/workflows/` para activarlo).
- **Comprobación automática** de que la documentación y la aplicación coinciden: `npm run comprobar` (348 comprobaciones).
- No se ha hecho OpenAPI porque Matilda no tiene API: todo ocurre en el navegador.

## Regenerar la documentación
```bash
cd documentacion
npm install
npm run docs        # ayuda navegable, manual, ayuda de la app y documentación del código
npm run comprobar   # ¿documentación y aplicación dicen lo mismo?
```

## Pruebas
- `pruebas.html`: 59 pruebas unitarias en el navegador.
- `npm run comprobar`: 348 comprobaciones de la documentación (pantallas y campos con ayuda, tutoriales que apuntan a elementos reales, diccionario de datos completo, páginas con idioma y texto alternativo, contraste).
- `preparacion/004-e2e-ayuda.html`: recorre la ayuda como una persona (botón, F1, campos, tutoriales y enlaces).

## Limitaciones
- La ayuda está solo en español.
- Las capturas son de la versión actual; hay que rehacerlas si cambia el aspecto.
- El flujo de GitHub Actions no se ha podido probar fuera de GitHub.
- No hay vídeo tutorial.
