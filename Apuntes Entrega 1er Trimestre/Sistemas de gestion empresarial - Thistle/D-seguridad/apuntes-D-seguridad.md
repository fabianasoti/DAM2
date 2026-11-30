# 8 de 8: Thistle: seguridad, roles y mantenimiento

## Acceso
**Tener iniciado:** Apache. No hace falta nada más.

```bash
sudo service apache2 start
```

**URL:**

```
http://localhost/Github/DAM2/DAM2/006-Sistemas%20de%20gesti%C3%B3n%20empresarial/Entrega%20final%20-%20primera%20evaluacion/01-thistle-pms/proyecto/001-login.html
```

**Contraseña de todos:** `Thistle2026!`

| Rol | Usuario |
|---|---|
| Recepción | `sergio.molina@cardomarino.example` |
| Recepción (segunda) | `irene.campos@cardomarino.example` |
| Administración | `lucia.ferrer@cardomarino.example` |
| Limpieza | `rosa.delgado@cardomarino.example` |
| Mantenimiento | `pablo.navarro@cardomarino.example` |

**En este vídeo:** recepción, limpieza y administración, cada una en una ventana distinta para no compartir sesión (normal, privada y otro navegador). El bloqueo se prueba con Irene.

## Antes de grabar
- Ten abiertos `api/002-sesion.php` (líneas 20-58) y la vista Auditoría.
- Ensaya el bloqueo: cinco contraseñas mal y luego la buena (dura 10 minutos).

## Guion de vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Login | No todos deben ver lo mismo. |
| 0:20-0:50 | 5 intentos mal con Irene | Se bloquea, aunque luego sea la buena. |
| 0:50-1:20 | Limpieza resuelve un parte | La habitación queda disponible. |
| 1:20-1:35 | Avisar avería en la piscina, buscar "agua" | Zonas comunes y buscador de objetos. |
| 1:35-1:50 | Avería urgente en una habitación | La habitación se bloquea. |
| 1:50-2:30 | Auditoría y `002-sesion.php` | Contraseñas cifradas y registro. |

**Si algo falla**
- Te bloqueas tú: espera 10 minutos o borra `proyecto/data/003-thistle.db` (se crea sola, con los datos de ejemplo de nuevo).
- No hay averías: créala desde Operaciones → Averías.

## Texto de la publicación

**¿Dejarías que cualquiera en un hotel pudiera ver los datos de todos los huéspedes?** Allí trabaja gente muy distinta, como recepción, limpieza, mantenimiento y dirección. No todos necesitan ver lo mismo, y cuando algo falla viene bien saber quién hizo qué.

En el sistema de gestión que he desarrollado para un hotel ficticio, cada persona entra con su cuenta y su rol decide lo que ve. Limpieza sabe qué habitaciones preparar y mantenimiento ve las averías. Se puede avisar de una avería en una habitación o en una zona común buscando qué se ha roto, y si es grave y está en una habitación, esta se bloquea hasta que se arregle.

Es una aplicación web con PHP y SQLite, y tenía claro que esconder un botón no protege nada, así que **los permisos se comprueban en el servidor**. Las contraseñas se guardan como hash y, tras cinco intentos fallidos, la cuenta se bloquea diez minutos; el inconveniente es que alguien podría bloquear a otra persona a propósito. Me basé en lo aprendido en clase, y la IA también ha sido una excelente herramienta de apoyo.

En las pruebas cada rol accedió solo a lo suyo y el bloqueo aguantó **incluso con la contraseña correcta**. También salió un fallo, se creaban sesiones a visitantes sin identificar, y lo dejé corregido.

Para usarlo en un hotel de verdad faltaría cifrar la conexión con HTTPS, añadir doble factor y poder recuperar la contraseña. Es un paso más hacia mi proyecto final, y los datos de los huéspedes merecen que lo haga bien. ¡Gracias por leerme!
