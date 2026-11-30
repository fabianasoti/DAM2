# 3 de 8: Reparto de cálculo

## Acceso
**Usuario y contraseña:** no tiene.

**Tener iniciado:** Apache.

```bash
sudo service apache2 start
```

**URL** (la misma en todas las ventanas):

```
http://localhost/Github/DAM2/DAM2/003-Programaci%C3%B3n%20de%20servicios%20y%20procesos/Entrega%20final%20-%20primera%20evaluacion/03-reparto-calculo/proyecto/
```

En una ventana pulsa **"Soy el maestro"** y en las otras tres **"Soy un esclavo"**.

## Antes de grabar
- 4 ventanas a la vista a la vez (1 maestro y 3 esclavos): el navegador frena las pestañas ocultas.
- Valores: **100** ventas por paquete y **30000000** de carga artificial.
- Ensaya: debe durar lo bastante para hablar. Si una mesa sale en rojo y ese esclavo sigue trabajando, baja la carga.
- Pulsa "Reiniciar" antes de grabar.
- Ten abierto `php/trabajo.php` en el editor.

## Guion de vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Maestro | Como corregir exámenes entre varios. |
| 0:20-0:40 | 2 o 3 ventanas de esclavo | Cada navegador es un ayudante. |
| 0:40-1:00 | "Preparar trabajo" | Los paquetes van a las mesas; candado al cogerlos. |
| 1:00-1:20 | Cerrar un esclavo | Mesa en rojo; a los 30 s otro coge su paquete. |
| 1:20-2:00 | Barras y "Comprobado" | La suma coincide con la del archivo. |
| 2:00-2:30 | `php/trabajo.php` | `flock`: nadie coge el mismo paquete. |

**Si algo falla**
- No hay más ordenadores: usa varias ventanas.
- Va demasiado rápido: sube la carga o baja las ventas por paquete.
- La escena no se mueve: "Reiniciar", "Preparar trabajo" otra vez y recarga con Ctrl+F5.
- Como evidencia: `preparacion/pruebas/salida-concurrencia.txt` y `salida-perdido.txt`.

## Texto de la publicación

**¿Y si en vez de que un solo ordenador haga todas las cuentas, las repartimos entre varios?** Imagina que tienes cinco papelerías y quieres saber cuánto ha ingresado cada una este mes. Cuando las ventas se acumulan, un equipo puede quedarse ocupado un buen rato mientras los de al lado no hacen nada.

He desarrollado una aplicación web que lo reparte como cuando se corrigen exámenes entre varios. Un ordenador prepara montoncitos de ventas y los demás van cogiendo uno, lo calculan y lo devuelven. Al final se ven los ingresos de cada tienda y el producto más vendido, y en pantalla se sigue cada paquete hasta que se termina.

Lo delicado era que dos no cogieran el mismo. Guardo la cola en un archivo del servidor, con PHP, y un **candado** solo deja pasar a uno cada vez; elegí esto en lugar de una base de datos porque lo hemos visto en clase y para un aula es suficiente. Si alguien cierra su ventana a medias, a los 30 segundos su paquete pasa a otro. Y el dinero va en céntimos, para que las sumas salgan exactas. La IA ha sido, además, una excelente herramienta de apoyo.

Lo probé con ayudantes simulados: con 16 a la vez y 480 paquetes **no se repitió ninguno** y el total coincidió con el del archivo. Con 60 paquetes, pasar de uno a ocho ayudantes bajó el tiempo de 74 a 31 segundos. Eso sí, añadí carga artificial, porque las ventas de ejemplo se suman en un suspiro.

Todavía no tiene contraseñas y depende de un único servidor. Lo siguiente sería usar una base de datos e identificar a quien participa, para que la dueña de esas papelerías pueda fiarse de las cifras también fuera del aula. ¡Gracias por leerme!
