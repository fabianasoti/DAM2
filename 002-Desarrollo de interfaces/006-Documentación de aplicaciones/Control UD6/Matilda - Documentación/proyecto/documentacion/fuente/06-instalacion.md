---
descripcion: Requisitos, instalación, configuración y administración de Matilda.
---
# Instalación, configuración y administración

Matilda es una aplicación web estática: no necesita base de datos ni programas en el servidor, solo algo que sirva los archivos.

## Requisitos

| Qué | Requisito |
|---|---|
| Navegador | Chrome o Edge 105 o posterior, Firefox 110 o posterior, o Safari 16 o posterior. Usa módulos de JavaScript, componentes web y consultas de contenedor. |
| Servidor de archivos | Cualquiera: PHP, Python, Apache, Nginx… |
| Espacio | Unos 4 MB para la aplicación. Los datos de cada persona ocupan lo que ocupe su navegador (unos 5 MB como máximo). |
| Internet | Opcional. Solo hace falta para cargar las tipografías de Google Fonts; sin conexión se usan las del sistema. |

Las librerías de informes (pdfmake, Chart.js y SheetJS) ya están en la carpeta `lib/`: **no hay que instalar nada con npm** para usar la aplicación.

## Instalación

Elige una de estas formas. En todas, la carpeta que se sirve es `proyecto/`.

### Con PHP (la más rápida)

```bash
cd proyecto
php -S localhost:8000
```

Abre `http://localhost:8000`.

### Con Python

```bash
cd proyecto
python3 -m http.server 8000
```

### Con Apache

1. Copia la carpeta `proyecto/` a la carpeta pública, por ejemplo `/var/www/html/matilda/`.
2. Abre `http://localhost/matilda/`.

No hace falta dar permisos de escritura: la aplicación no escribe en el servidor.

### Con Nginx

Sirve la carpeta como sitio estático:

```nginx
server {
  listen 80;
  server_name matilda.local;
  root /var/www/matilda;
  index index.html;
  types { application/javascript js mjs; }
}
```

> **No abras `index.html` con doble clic** (dirección `file://`). Los navegadores bloquean los módulos de JavaScript en ese caso y verás la página vacía.

## Configuración

Matilda **no tiene archivos de configuración**. Lo que se puede ajustar es:

| Qué | Dónde | Cómo |
|---|---|---|
| Puerto y dirección | El servidor | Con PHP: `php -S 0.0.0.0:8080`. Con Apache o Nginx, su configuración. |
| Preferencias de cada persona | Dentro de la aplicación | **Ajustes**. |
| Política de seguridad (CSP) | `index.html`, etiqueta `<meta http-equiv="Content-Security-Policy">` | Si alojas las tipografías en tu servidor, quita las direcciones de Google Fonts. |
| Tipografías | `css/001-tokens.css` | Cambia el `@import` por tus archivos. |

Cada **dirección distinta es un sitio distinto para el navegador**: `localhost:8000` y `localhost:8080` no comparten datos. Si cambias de puerto o de dominio, tus datos «desaparecen» (siguen en la otra dirección).

## Administración

### Copias de seguridad

Cada persona hace su copia en **Ajustes → Tus datos → Descargar copia**. No hay copias en el servidor porque los datos no pasan por él. Recomienda hacerla al terminar cada semana de trabajo.

### Restaurar o mover datos a otro equipo

1. En el equipo de origen: **Descargar copia**.
2. En el de destino: abre Matilda y entra con cualquier nombre.
3. **Ajustes → Tus datos → Restaurar copia** y elige el archivo.

### Borrar los datos

- **Una persona:** **Ajustes → Tus datos → Borrar todo**. Pide confirmación.
- **Desde el navegador:** borra los datos del sitio (Chrome: Configuración → Privacidad → Cookies y datos de sitios).

### Usuarios

No hay cuentas. Los datos pertenecen al **perfil del navegador**. Para que varias personas usen el mismo equipo, cada una debe usar su propio perfil del navegador.

### Actualizar la aplicación

Sustituye los archivos de `proyecto/` por los nuevos. Los datos se conservan porque viven en el navegador, no en esa carpeta. Al cargarlos, Matilda repara cualquier campo que falte.

### Regenerar la ayuda

La ayuda se genera desde los archivos Markdown de `documentacion/fuente/`:

```bash
cd documentacion
npm install
npm run docs
```

Esto crea la carpeta `ayuda/` (la ayuda navegable, el manual completo y la ayuda de la aplicación) y la documentación del código en `ayuda/api/`. Si se te olvida, al pulsar «?» la aplicación te lo dice.

## Resolución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| La página está vacía | Se abrió con `file://` | Sirve la carpeta con un servidor (ver arriba). |
| «Uy, no he podido guardar los cambios» | El navegador no deja guardar: modo privado, espacio lleno o datos del sitio bloqueados | Sal del modo privado; quita imágenes sin usar en la mesa; descarga una copia y libera espacio. |
| Mis datos han desaparecido | Estás en otra dirección, otro navegador u otro perfil | Vuelve a la dirección de siempre, o restaura una copia. |
| El PDF o el Excel no se descargan | El navegador bloquea las descargas | Permite las descargas del sitio y vuelve a pulsar el botón. |
| «No he podido generar ese archivo» | Falta una librería de `lib/` o una política de seguridad la bloquea | Comprueba que existen `lib/pdfmake.min.js`, `lib/vfs_fonts.js`, `lib/chart.umd.min.js` y `lib/xlsx.full.min.js`. |
| Al pulsar «?» dice que la ayuda no se ha generado | Falta la carpeta `ayuda/` | Ejecuta `npm run docs` (ver arriba). |
| Los gráficos no salen en el informe | Chart.js no se ha cargado | Recarga con <kbd>Ctrl</kbd>+<kbd>F5</kbd> y comprueba `lib/chart.umd.min.js`. |
| La tipografía se ve distinta | Sin conexión | No afecta al funcionamiento. |
| <kbd>F1</kbd> abre la ayuda del navegador | Algunos navegadores se adelantan | Pulsa el botón **?** de la barra superior. |
