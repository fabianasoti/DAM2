# matilda-componentes 1.1.0

Cinco componentes web (Custom Elements + Shadow DOM) sin dependencias.

## Instalación y uso

```bash
npm install ./matilda-componentes-1.1.0.tgz
```

```html
<script type="module" src="node_modules/matilda-componentes/index.js"></script>
<mt-anillo valor="3" maximo="5" etiqueta="Tareas de hoy"></mt-anillo>
```

También se puede copiar la carpeta e importar `index.js`. Necesita servirse por HTTP (los módulos no cargan con `file://`).

El aspecto se adapta con variables CSS: `--cta`, `--surface`, `--surface-alt`, `--text`, `--border`, `--success`, `--warning`.

## `<mt-temporizador>`
| Atributo | Por defecto | Descripción |
|---|---|---|
| `metodo` | `pomodoro` | `pomodoro`, `52-17`, `profundo`, `flowtime`, `personalizado` |
| `trabajo`, `descanso`, `descanso-largo` | según el método | minutos |
| `ciclos` | 4 (2 en `profundo`) | rondas antes del descanso largo |

- **Propiedades:** `metodo`, `fase`, `segundos`, `enMarcha`
- **Métodos:** `iniciar()`, `pausar()`, `reiniciar()`, `saltar()`, `elegirMetodo(clave)`
- Cada método de trabajo se muestra como una tarjeta con su explicación y para qué tareas conviene.
- **Eventos:** `mt-inicio`, `mt-pausa`, `mt-tick`, `mt-fase` (`{fase, segundos, siguiente, rondas}`), `mt-metodo`

## `<mt-anillo>`
| Atributo | Por defecto |
|---|---|
| `valor` | 0 |
| `maximo` | 100 |
| `etiqueta` | `Progreso` |
| `unidad`, `color` | vacío |

- **Propiedades:** `valor`, `maximo`, `porcentaje`
- **Métodos:** `incrementar(cantidad = 1)`
- **Eventos:** `mt-completo`

## `<mt-racha>`
| Atributo | Por defecto |
|---|---|
| `titulo` | `Racha` |
| `semanas` | 12 (máximo 53) |
| `hoy` | el día actual |

- **Propiedades:** `dias` (lista `AAAA-MM-DD`), `actual`, `mejor`
- **Métodos:** `marcar(dia)`
- **Eventos:** `mt-dia` (`{dia, hecho}`)

## `<mt-insignia>`
| Atributo | Por defecto |
|---|---|
| `nombre` | `Logro` |
| `descripcion`, `color` | vacío |
| `simbolo` | `★` |
| `progreso` / `meta` | 0 / 1 |
| `conseguida` | ausente |

- **Propiedades:** `progreso`, `meta`, `conseguida`
- **Métodos:** `desbloquear()`
- **Eventos:** `mt-desbloqueada`, `mt-seleccion`

## `<mt-kanban>`
| Atributo | Por defecto |
|---|---|
| `titulo-pendiente`, `titulo-curso`, `titulo-hecho` | `Por hacer`, `En curso`, `Hecho` |
| `hoy` | el día actual |

- **Propiedades:** `tareas` (`{id, titulo, materia, limite, estado, completada}`), `filtro` (función que decide qué tarjetas se ven), `etiquetas` (`{id: texto}`)
- **Métodos:** `anadir(datos)`, `mover(id, estado)`, `eliminar(id)`
- **Eventos:** `mt-cambio`, `mt-completada` (`{tarea, enPlazo}`), `mt-editar`, `mt-antes-eliminar` (cancelable)

## Pruebas
Abre `../pruebas.html`.
