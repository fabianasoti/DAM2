# Ficha: Reparto de cálculo entre ordenadores

## Decisiones técnicas y alternativas descartadas
| Decisión | Alternativa descartada | Por qué |
|---|---|---|
| Cola en JSON con `flock` | Base de datos | Es lo visto en clase y suficiente para un aula. |
| Escena con fichas que se mueven y mesas por esclavo | Tablero de cuadrados | Se ve quién tiene cada paquete y qué pasa si alguien desaparece. |
| Cola en carpeta temporal | Carpeta del proyecto | No hace falta cambiar permisos. |
| Importes en céntimos enteros | Euros con decimales | Sumas exactas y comparación exacta. |
| Paquete perdido a los 30 s | Esperar indefinidamente | Un esclavo caído no bloquea el trabajo. |
| Comprobar contra suma directa | Fiarse del reparto | Detecta paquetes perdidos o duplicados. |
| Carga artificial | Solo los datos | 2400 filas tardan milisegundos; sin carga no se vería el reparto. Es artificial y lo digo. |

## Mediciones (reales)
Archivos en `pruebas/`. Servidor: `PHP_CLI_SERVER_WORKERS=8 php -S 127.0.0.1:8083 -t ../../proyecto`. Equipo: i7-1185G7, 4 núcleos y 8 hilos, Node 22, PHP 8.3.

Tiempo total (`salida-velocidad.txt`; comando `node pruebas.js velocidad`; 60 paquetes de 40 ventas, carga 10 000 000):
| Esclavos | 1 | 2 | 4 | 8 |
|---|---|---|---|---|
| Segundos | 74,39 | 49,76 | 35,93 | 30,86 |

Los esclavos son procesos Node que usan el mismo `trabajador.js`; no son navegadores.

## Pruebas ejecutadas
- `php -l` sobre los 6 PHP y `node --check` sobre los JS: sin errores.
- `node pruebas.js concurrencia` (`salida-concurrencia.txt`): 16 esclavos, 480 paquetes, 480 distintos, coincide.
- `node pruebas.js negativas` (`salida-negativas.txt`): entradas inválidas rechazadas, límites aplicados, reinicio.
- `node pruebas.js perdido` (`salida-perdido.txt`): paquete recuperado a los 31 s; entrega tardía rechazada.
- `node prueba-pagina.js` (`salida-pagina.txt`): 19 comprobaciones de la escena y del esclavo con navegador simulado, incluido un esclavo que no entrega (mesa en rojo y reasignación).
- A través de Apache: `preparar.php`, `estado.php` y `reiniciar.php` responden.
- No probado: varios ordenadores reales ni navegador real (la animación y los colores no los he visto).

## Fallos reales al construir y su corrección
Ninguno detectado en las pruebas.

## Limitaciones
Un solo servidor; sin autenticación; cola en archivo (no escala); con 4 núcleos el beneficio se queda en unas 2,4 veces; la medición usa procesos Node, no navegadores; el indicador de candado es ilustrativo y el aviso de "no responde" a los 8 s puede saltar en un equipo muy lento.

## Siguiente mejora
Base de datos para la cola y esclavos autenticados.
