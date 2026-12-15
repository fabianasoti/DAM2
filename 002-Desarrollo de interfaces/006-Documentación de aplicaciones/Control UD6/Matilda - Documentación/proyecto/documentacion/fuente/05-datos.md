---
descripcion: Cómo y dónde guarda Matilda la información, campo por campo.
---
# Cómo se guardan los datos

Matilda no tiene base de datos ni servidor: guarda todo en el navegador, como un único documento JSON. Esta página describe ese documento.

## Dónde se guarda

| Dónde | Clave | Qué contiene | Cuándo se borra |
|---|---|---|---|
| `localStorage` | `matilda.v1` | Todos tus datos (el documento que se describe abajo) | Solo si tú lo borras: «Borrar todo», o los datos del sitio en el navegador |
| `sessionStorage` | `matilda.dentro` | El valor `si` mientras la sesión está abierta, para no pedir el nombre otra vez | Al cerrar la pestaña o pulsar «Salir» |

El documento se guarda cada vez que algo cambia. Su tamaño máximo es el del navegador (unos 5 MB); las imágenes que subes a la mesa son lo que más ocupa.

## Esquema

![Diagrama del modelo de datos: un área contiene libretas y las libretas contienen notas; las tareas, los bloques de concentración y los plazos se relacionan con áreas y tareas](img/modelo-datos.svg "Relaciones entre los datos")

Las líneas continuas son relaciones. Las **claves** están en negrita en las tablas siguientes.

## Diccionario de datos

### Documento principal

| Campo | Tipo | Descripción |
|---|---|---|
| `version` | número | Versión del formato. Ahora es `1`. |
| `perfil` | objeto | Datos de la persona. |
| `ajustes` | objeto | Preferencias. |
| `accesos` | lista de fechas | Días en los que se ha entrado. |
| `tareas` | lista de objetos | Las tareas. |
| `plazos` | objeto | Si cada tarea terminada llegó en plazo. |
| `eventos` | lista de objetos | Las citas de la agenda. |
| `materias` | lista de objetos | Las áreas, con sus libretas y notas. |
| `tiempo` | objeto | Segundos con la aplicación a la vista, por día. |
| `sesiones` | lista de objetos | Los bloques de concentración terminados. |
| `logros` | objeto | Insignias conseguidas y el día en que se consiguieron. |
| `pizarra` | objeto | La mesa de la pantalla «Hoy». |

Las fechas son texto con la forma `AAAA-MM-DD`, en la hora del equipo.

### `perfil`

| Campo | Tipo | Descripción |
|---|---|---|
| `nombre` | texto | Cómo te llama Matilda. Hasta 30 caracteres. |

### `ajustes`

| Campo | Tipo | Valores | Descripción |
|---|---|---|---|
| `paleta` | texto | `bosque`, `lavanda`, `rosa`, `salvia` | Color de la aplicación. Si llega otro valor (de una versión anterior), se usa `bosque`. |
| `oscuro` | verdadero/falso | | Modo oscuro. |
| `letra` | número | 14 a 22 | Tamaño de letra en píxeles. |
| `metaTareas` | número | 1 a 20 | Tareas que quieres terminar al día. |
| `metaMinutos` | número | 5 a 600 | Minutos de concentración al día. |
| `temporizador` | objeto (opcional) | | Último método elegido: `metodo`, `trabajo`, `descanso`, `descanso-largo`, `ciclos`. |

### `tareas`

| Campo | Tipo | Descripción |
|---|---|---|
| **`id`** | texto | Identificador único, empieza por `t`. |
| `titulo` | texto | Qué hay que hacer. |
| `materia` | texto | **Nombre** del área (no su `id`). Vacío si no tiene. Al renombrar un área se actualiza aquí. |
| `limite` | fecha o vacío | Fecha límite. |
| `estado` | texto | `pendiente`, `curso` o `hecho`. |
| `completada` | fecha o vacío | Día en que pasó a «hecho». |

### `plazos`

Cada clave es el `id` de una tarea terminada que tenía fecha límite; el valor es un objeto con `dia` (fecha en que se terminó) y `enPlazo` (verdadero/falso). Si la tarea se reabre, su entrada desaparece.

### `eventos`

| Campo | Tipo | Descripción |
|---|---|---|
| **`id`** | texto | Identificador único, empieza por `e`. |
| `fecha` | fecha | Día de la cita. |
| `hora` | texto | `HH:MM`, o vacío. |
| `titulo` | texto | Qué es. |

### `materias` (áreas), `cuadernos` (libretas) y `notas`

| Campo | Tipo | Descripción |
|---|---|---|
| **`id`** | texto | Identificador. El área inicial es `general`; los demás empiezan por `m`. |
| `nombre` | texto | Nombre del área. |
| `color` | texto | Color en hexadecimal, por ejemplo `#7F8F57`. |
| `cuadernos` | lista | Las libretas del área. |

Cada libreta tiene `id` (empieza por `c`), `nombre` y `notas`. Cada nota tiene `id` (empieza por `n`), `nombre` y `texto`. Siempre existe al menos un área.

### `tiempo`

Cada clave es un día; el valor, los segundos que la aplicación estuvo a la vista ese día. Se cuenta cada 15 segundos y solo con la pestaña visible.

### `sesiones`

| Campo | Tipo | Descripción |
|---|---|---|
| `dia` | fecha | Día del bloque. |
| `segundos` | número | Duración. Nunca menos de 60. |
| `materia` | texto | **`id`** del área. |
| `metodo` | texto | `pomodoro`, `52-17`, `profundo`, `flowtime` o `personalizado`. |
| `tarea` | texto | `id` de la tarea, o vacío. |

### `logros`

Cada clave es el identificador de una insignia (`primera`, `diez`, `racha3`, `racha7`, `plazo5`, `hora1`, `hora10`, `rondas4`, `notas5`) y su valor es el día en que se consiguió. Una vez conseguida, no se quita.

### `accesos`

Lista de fechas sin repetir. Con ella se calcula la racha de entrada.

### `pizarra`

| Campo | Tipo | Descripción |
|---|---|---|
| `version` | número | `2`. |
| `piezas` | lista | Piezas de la mesa: `id`, `tipo`, `ancho`, `texto`, `z` y, si se han movido, `x` e `y`. |
| `atajos` | lista de texto | Atajos elegidos para «A un toque». |
| `pegatinas` | lista | `id`, `dibujo`, `propia`, `x`, `y`, `tam`, `giro` y `z`. |
| `propias` | lista | Imágenes subidas: `id` y `src` (la imagen en formato de datos). |
| `ultimaLibreta` | texto | `id` de la última libreta abierta. |

## Relaciones e integridad

- Un **área** tiene muchas libretas; una **libreta**, muchas notas. Si se elimina un área, se eliminan sus libretas y notas, pero **las tareas se conservan** (su `materia` queda vacía).
- Una **tarea** se relaciona con su área **por el nombre**.
- Un **bloque** (`sesiones`) se relaciona con su área **por el `id`** y, si la hay, con su tarea por el `id`.
- Los identificadores se crean con la fecha y un número al azar, por eso no se repiten.

Al cargar los datos, Matilda **comprueba y repara** el documento: lo que falte se repone con valores por defecto y lo que tenga un tipo inesperado se descarta. Si el documento está estropeado del todo, se empieza de cero sin romper la aplicación.

## Copias de seguridad y conservación

- La copia es el mismo documento, en un archivo `.json`. Se restaura con **Restaurar copia**, que además lo comprueba.
- No hay copias automáticas: los datos solo existen en este navegador hasta que descargas una copia.
- No hay datos personales más allá del nombre que escribes. Nada sale del navegador.
