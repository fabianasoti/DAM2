# 7 de 8: Thistle: dashboard, facturación y datos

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

**En este vídeo:** entra como administración o recepción → Informes → Dashboard.

**Terminal para la exportación programada:**

```bash
cd /var/www/html/Github/DAM2/DAM2/006*/Entrega*/01-thistle-pms/proyecto
```

```bash
php "servicios/004-exportar programado.php"
```

El resultado queda apuntado en `data/exportaciones/log.txt`.

## Antes de grabar
- Ten abiertos `api/008-kpis.php` (líneas 32-48) y `servicios/004-exportar programado.php`.
- Ensaya la exportación programada antes.

## Guion de vídeo (2 min 30 s)
| Tiempo | Qué se ve | Qué digo |
|---|---|---|
| 0:00-0:20 | Dashboard | Respuestas sin hojas de cálculo. |
| 0:20-0:50 | Tarjetas | Ocupación, precio medio e ingresos por habitación. |
| 0:50-1:20 | Gráficas, ratón sobre una barra | 12 meses, cada una con su fórmula. |
| 1:20-1:50 | `008-kpis.php` | Todo sale de consultas SQL. |
| 1:50-2:10 | Facturas e informes para imprimir | La factura se crea sola al check-out. |
| 2:10-2:30 | Exportar y `004-exportar programado.php` | CSV y copia programada, sin contraseñas. |

**Si algo falla**
- El dashboard tarda: recarga (en mis pruebas respondía en unos 70 ms).
- Para hablar de rendimiento: `preparacion/mediciones/rendimiento.txt`.

## Texto de la publicación

**¿Sabrías decir ahora mismo cómo le fue a tu negocio el mes pasado?** Quien dirige un hotel necesita saber cuánto se ha ocupado, a qué precio y por dónde llegan las reservas. Si eso está repartido en hojas sueltas, cada pregunta es un buen rato de buscar y sumar.

He desarrollado un panel que enseña la ocupación, el precio medio por noche y los ingresos por habitación de los últimos doce meses, los ingresos por canal y las habitaciones ocupadas en las próximas dos semanas. Además, la factura se crea sola al hacer el check-out, hay informes para imprimir y los datos se pueden exportar.

Forma parte de una aplicación web con PHP y SQLite. Preferí que las cuentas las haga la base de datos con **consultas SQL**, en lugar de mandar todas las reservas al navegador, aunque las consultas salgan más complicadas. Debajo de cada gráfica está la fórmula, para que no haya que creerse la cifra porque sí, y las exportaciones nunca incluyen contraseñas. Me he basado en lo que hemos visto en clase, y la IA ha sido una excelente herramienta de apoyo.

Para fiarme de los números, comparé los doce meses con otro cálculo hecho aparte, noche a noche, y **coincidieron**. Con casi cinco mil reservas de ejemplo, el panel responde en unos 70 milisegundos.

Tiene límites: reparte el precio de cada estancia a partes iguales entre sus noches y todavía no compara con el año anterior. Esa comparación va la primera en mi lista, porque saber cómo fue el mes ayuda más si sabes con qué compararlo. ¡Gracias por leerme!
