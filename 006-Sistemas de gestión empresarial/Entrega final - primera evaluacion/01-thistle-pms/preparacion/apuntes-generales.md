# Apuntes generales: Thistle PMS (para los 4 aspectos)

Los apuntes específicos de cada aspecto están en `apuntes-A-reservas.md`, `apuntes-B-tablero.md`, `apuntes-C-dashboard.md` y `apuntes-D-seguridad.md`. Aquí está lo que comparten: arquitectura, modelo de datos, consultas importantes y cómo arrancarlo.

## 1. Resumen
Un PMS (sistema de gestión hotelera) para un hotel pequeño ficticio, el "Hotel Cardo Marino" (50 habitaciones, 5 plantas). Gestiona reservas con disponibilidad y precio por temporada (incluido el cambio de habitación y de fechas arrastrando), el estado de cada habitación, las averías de habitaciones y zonas comunes, la limpieza y la facturación, y muestra indicadores hoteleros. Parte de tu entrega de la UD4. Sale de tu ERP de clase (núcleo, API, datos) y es el paso previo a tu TFG. Usa tu identidad corporativa (`css/001-tokens.css`).

## 2. Mapa de archivos
| Carpeta | Contenido |
|---|---|
| `index.html`, `001-login.html` | Aplicación y pantalla de entrada. |
| `api/` | Servicios PHP que devuelven JSON: numerados: `002-sesion`, `004-crud` (genérico), `005-reservas`, `006-tablero`, `007-mantenimiento`, `008-kpis`, `009-consultas`, `010-facturas`, `011-informes`, `012-integracion`, más `001-comun.php` (funciones compartidas) y `003-entidades.php` (campos y permisos). |
| `js/` | `002-nucleo.js` (helpers, avisos, panel), `009-principal.js` (menú por rol), una vista por módulo, `003-graficas.js` (SVG a mano). |
| `data/` | `001-schema.sql`, `002-config.json`, los procedimientos MySQL y `.htaccess` (bloquea la descarga). La base `003-thistle.db` se crea sola al primer acceso. |
| `servicios/` | `001-instalar.php` (datos de ejemplo), `003-salida.php` y `002-entrada.php` (CSV/JSON), `004-exportar programado.php` (cron). |

Orden: el navegador abre `001-login.html` → `api/002-sesion.php` valida y crea la sesión → `index.html` pide `002-sesion.php?accion=yo` y dibuja el menú según el rol → cada vista llama a su API.

## 3. Arquitectura y decisiones
- **Cliente-servidor estricto** (HTML/JS + PHP + fetch con JSON), como en clase. Alternativa descartada: PHP que genera el HTML; se pierde la separación y las pruebas independientes.
- **SQLite**: sin servidor, un solo archivo; tu profe lo recomienda para prototipar. Coste: un solo escritor a la vez (se gestiona con transacciones). Alternativa: MySQL, que ya tienes en el equipo.
- **Una API por módulo + un CRUD genérico** para las entidades simples. La lógica de negocio (reservas, mantenimiento) está en el servidor, nunca en el navegador.
- **Los permisos se deciden en el servidor** (`exigir_rol`); el menú del navegador solo es comodidad.
- **Sin librerías**: gráficas SVG, calendario y plano hechos a mano.

## 4. Modelo de datos
```
usuarios (1) ──< mantenimiento >── (0..1) habitaciones (1) ──< reservas >── (1) clientes
zonas (0..1) ──< mantenimiento >── (0..1) elementos      reservas (1) ── (0..1) facturas
usuarios (1) ──< auditoria                temporadas (suelta: multiplicador de precio)
                                          intentos_login (suelta: bloqueo de fuerza bruta)
```
| Entidad | Claves y restricciones principales |
|---|---|
| `habitaciones` | `numero` único; `tipo` (Individual, Doble, Suite); `estado` (disponible, ocupada, sucia, mantenimiento); `precio_noche > 0`. |
| `clientes` | `dni_pasaporte` único; email opcional. |
| `reservas` | FK a habitación y cliente; `CHECK fecha_salida > fecha_entrada`; `estado` (confirmada, check-in, check-out, cancelada); `canal` (directo, web, agencia, telefono); `importe_total`. **Disparadores** que impiden solapes. |
| `temporadas` | rango de fechas y multiplicador (baja 0,85; media 1,00; alta 1,35; Navidad 1,25). |
| `mantenimiento` | De una habitación **o** de una zona (`CHECK`, nunca las dos); objeto estropeado opcional; usuario asignado; `tipo` (avería, limpieza: solo en habitaciones); `prioridad`; `estado`. |
| `zonas` | 17 zonas comunes (piscina, ascensor, pasillos…). |
| `elementos` | 41 objetos que se pueden estropear, en 7 categorías, con palabras de búsqueda. |
| `facturas` | Una por estancia, creada sola al hacer el check-out; no se puede modificar ni borrar. |
| Vistas | `v_reservas_detalle`, `v_clientes_resumen`, `v_paises`, `v_facturas`. |
| `usuarios` | `rol` (admin, recepcion, mantenimiento, limpieza); `password_hash` (nunca la contraseña). |
| `auditoria` | quién hizo qué y cuándo. |

## 5. Consultas importantes (reales)
**¿Hay solape?** (`api/005-reservas.php` 40-47, y el mismo criterio en los disparadores)
```sql
SELECT COUNT(*) FROM reservas
WHERE habitacion_id = ? AND estado <> 'cancelada' AND id <> ?
  AND fecha_entrada < :salida AND :entrada < fecha_salida
```
Dos estancias se pisan si cada una empieza antes de que termine la otra. Salir un día y entrar otro en la misma fecha no es solape.

**Habitaciones disponibles** (`api/005-reservas.php` 220-241): las que no están en mantenimiento, caben los huéspedes y `NOT EXISTS` una reserva activa que se pise.

**Ocupación, ingresos por mes** (`api/008-kpis.php` 32-48): `WITH RECURSIVE` genera los 12 meses y para cada reserva cuenta las noches que caen dentro del mes con `MIN(salida, fin_mes) − MAX(entrada, inicio_mes)`; el importe se reparte entre sus noches.

**Próximos 14 días** (`api/008-kpis.php` 72-83): otra CTE recursiva de días con subconsultas que cuentan ocupadas, llegadas y salidas.

## 6. Ejecución y datos
Opción rápida (sin Apache), desde `proyecto/`:
```
php -S localhost:8000
```
y abrir `http://localhost:8000/001-login.html`. Con Apache: `http://localhost/Github/DAM2/DAM2/006-Sistemas%20de%20gesti%C3%B3n%20empresarial/Entrega%20final%20-%20primera%20evaluacion/01-thistle-pms/proyecto/001-login.html`.
Requisito: la extensión SQLite de PHP. Con Apache, `data/` tiene que ser escribible por el grupo `www-data` (`chgrp www-data data && chmod 2775 data`, dentro de `proyecto/`). La base la crea quien entra primero; para usarla también con el otro, bórrala y vuelve a crearla, o dale escritura al grupo.
Datos de ejemplo (inventados): 50 habitaciones, 400 clientes (documentos `ZZ…`, correos `example.com`), unas 5000 reservas de un año atrás a tres meses adelante, 21 temporadas. Se calculan respecto a **hoy**, así siempre hay llegadas y salidas.
Usuarios (contraseña de todos: `Thistle2026!`): `lucia.ferrer@` (admin), `sergio.molina@` (recepción), `irene.campos@` (recepción), `pablo.navarro@` (mantenimiento), `rosa.delgado@` y `nuria.vidal@` (limpieza), todos con `@cardomarino.example`.

## 7. Verificación global
- Servidor, con PHP y SQLite reales: 109 comprobaciones base, 46 de las adaptaciones de la UD4 y 53 de las ampliaciones (`pruebas/`).
- Interfaz: 47 comprobaciones con un navegador simulado. **No es un navegador real.**
- Rendimiento medido (`mediciones/rendimiento.txt`).

## 8. Limitaciones
SQLite admite un solo escritor a la vez; no hay HTTPS ni recuperación de contraseña; la facturación es simplificada y no hay pagos; el aspecto visual no lo he visto en un navegador real; las fuentes vienen de Google (hace falta internet, si no se usan las del sistema).
