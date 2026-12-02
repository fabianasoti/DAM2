<?php
// Instalador: crea data/003-thistle.db con el esquema y datos de ejemplo inventados.
// Las fechas de las reservas se calculan respecto al día de hoy, así siempre hay
// llegadas, salidas y huéspedes en casa para probar.
//
// Uso por consola:  php servicios/001-instalar.php           (crea la base si no existe)
//                   php servicios/001-instalar.php --forzar  (la borra y la vuelve a crear)
// También se ejecuta solo la primera vez que alguien usa la aplicación.

const CONTRASENA_DEMO = 'Thistle2026!';

// Domingo de Pascua de un año (algoritmo de Gauss/Meeus), para situar la Semana Santa
function domingo_de_pascua($anio) {
    $a = $anio % 19; $b = intdiv($anio, 100); $c = $anio % 100;
    $d = intdiv($b, 4); $e = $b % 4; $f = intdiv($b + 8, 25); $g = intdiv($b - $f + 1, 3);
    $h = (19 * $a + $b - $d - $g + 15) % 30; $i = intdiv($c, 4); $k = $c % 4;
    $l = (32 + 2 * $e + 2 * $i - $h - $k) % 7; $m = intdiv($a + 11 * $h + 22 * $l, 451);
    $mes = intdiv($h + $l - 7 * $m + 114, 31);
    $dia = (($h + $l - 7 * $m + 114) % 31) + 1;
    return sprintf('%04d-%02d-%02d', $anio, $mes, $dia);
}

function instalar_base($forzar = false) {
    $ruta = dirname(__DIR__) . '/data/003-thistle.db';
    if (file_exists($ruta)) {
        if (!$forzar) {
            return false;    // ya está instalada
        }
        unlink($ruta);
    }

    mt_srand(2026);    // misma semilla: siempre salen los mismos datos
    date_default_timezone_set('Europe/Madrid');

    try {
        return crear_datos($ruta);
    } catch (Throwable $error) {
        if (file_exists($ruta)) { unlink($ruta); }    // no dejamos una base a medias
        throw $error;
    }
}

function crear_datos($ruta) {
    $db = new SQLite3($ruta);
    $db->enableExceptions(true);
    $db->exec(file_get_contents(dirname(__DIR__) . '/data/001-schema.sql'));
    $db->exec('BEGIN');

    $hoy = date('Y-m-d');

    // ---------- Personal ----------
    $personal = [
        ['Lucía Ferrer', 'lucia.ferrer@cardomarino.example', 'admin'],
        ['Sergio Molina', 'sergio.molina@cardomarino.example', 'recepcion'],
        ['Irene Campos', 'irene.campos@cardomarino.example', 'recepcion'],
        ['Pablo Navarro', 'pablo.navarro@cardomarino.example', 'mantenimiento'],
        ['Rosa Delgado', 'rosa.delgado@cardomarino.example', 'limpieza'],
        ['Nuria Vidal', 'nuria.vidal@cardomarino.example', 'limpieza'],
    ];
    $hash = password_hash(CONTRASENA_DEMO, PASSWORD_DEFAULT);
    $st = $db->prepare('INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)');
    foreach ($personal as $p) {
        $st->bindValue(1, $p[0]); $st->bindValue(2, $p[1]); $st->bindValue(3, $hash); $st->bindValue(4, $p[2]);
        $st->execute(); $st->reset();
    }

    // ---------- Temporadas (año pasado, actual y siguiente) ----------
    $anio = (int)date('Y');
    $st = $db->prepare('INSERT INTO temporadas (nombre, fecha_inicio, fecha_fin, multiplicador) VALUES (?, ?, ?, ?)');
    $temporadas = [];
    for ($a = $anio - 1; $a <= $anio + 1; $a++) {
        $tramos = [
            ['Navidad', "$a-01-01", "$a-01-06", 1.25],
            ['Baja invierno', "$a-01-07", "$a-03-31", 0.85],
            ['Media primavera', "$a-04-01", "$a-06-30", 1.00],
            ['Alta verano', "$a-07-01", "$a-08-31", 1.35],
            ['Media otoño', "$a-09-01", "$a-10-31", 1.05],
            ['Baja noviembre', "$a-11-01", "$a-12-22", 0.85],
            ['Navidad', "$a-12-23", "$a-12-31", 1.25],
        ];
        // Fiestas de Valencia: van al final porque mandan sobre la temporada en la que caen
        $pascua = new DateTime(domingo_de_pascua($a));
        $tramos[] = ['Fallas', "$a-03-15", "$a-03-19", 1.40];
        $tramos[] = ['Semana Santa', (clone $pascua)->modify('-7 day')->format('Y-m-d'),
            (clone $pascua)->modify('+1 day')->format('Y-m-d'), 1.30];
        foreach ($tramos as $t) {
            $st->bindValue(1, $t[0]); $st->bindValue(2, $t[1]); $st->bindValue(3, $t[2]); $st->bindValue(4, $t[3]);
            $st->execute(); $st->reset();
            $temporadas[] = $t;
        }
    }

    // ---------- Habitaciones: 5 plantas de 10 ----------
    $distribucion = [   // por planta: individuales y dobles (el resto son suites)
        1 => [6, 4], 2 => [6, 4], 3 => [4, 6], 4 => [0, 10], 5 => [0, 2],
    ];
    $habitaciones = [];   // id => [precio, capacidad, tipo]
    $st = $db->prepare('INSERT INTO habitaciones (numero, planta, tipo, capacidad, precio_noche) VALUES (?, ?, ?, ?, ?)');
    foreach ($distribucion as $planta => $d) {
        for ($i = 1; $i <= 10; $i++) {
            if ($i <= $d[0]) { $tipo = 'Individual'; $cap = 1; $precio = 65 + ($i % 4) * 5; }
            elseif ($i <= $d[0] + $d[1]) { $tipo = 'Doble'; $cap = 2 + ($i % 2); $precio = 95 + ($i % 4) * 5; }
            else { $tipo = 'Suite'; $cap = 4; $precio = 165 + ($i % 4) * 10; }
            $numero = $planta . str_pad($i, 2, '0', STR_PAD_LEFT);
            $st->bindValue(1, $numero); $st->bindValue(2, $planta); $st->bindValue(3, $tipo);
            $st->bindValue(4, $cap); $st->bindValue(5, $precio);
            $st->execute(); $st->reset();
            $habitaciones[$db->lastInsertRowID()] = [$precio, $cap, $tipo];
        }
    }

    // ---------- Clientes inventados ----------
    // Documentos con prefijo ZZ y correos en example.com (dominio reservado): no son datos reales
    $nombres = ['Alba', 'Daniel', 'Marta', 'Hugo', 'Laura', 'Adrián', 'Sofía', 'Iván', 'Elena', 'Marcos',
        'Carla', 'Álvaro', 'Paula', 'Rubén', 'Nerea', 'Gonzalo', 'Claudia', 'Víctor', 'Noelia', 'Samuel',
        'Julia', 'Óscar', 'Lidia', 'Raúl', 'Inés', 'Tomás', 'Aitana', 'Mario', 'Beatriz', 'Jorge'];
    $apellidos = ['García', 'Martín', 'López', 'Sánchez', 'Pérez', 'Gómez', 'Ruiz', 'Hernández', 'Díaz', 'Moreno',
        'Álvarez', 'Muñoz', 'Romero', 'Alonso', 'Gutiérrez', 'Torres', 'Domínguez', 'Vázquez', 'Ramos', 'Gil',
        'Serrano', 'Blanco', 'Suárez', 'Molina', 'Castro', 'Ortega', 'Rubio', 'Marín', 'Sanz', 'Iglesias'];
    $paises = ['España', 'España', 'España', 'España', 'España', 'España', 'Francia', 'Francia', 'Alemania',
        'Alemania', 'Reino Unido', 'Reino Unido', 'Italia', 'Países Bajos', 'Portugal', 'Estados Unidos'];
    $numClientes = 400;
    $idiomas = ['España' => 'Español', 'Francia' => 'Francés', 'Alemania' => 'Alemán', 'Italia' => 'Italiano',
        'Portugal' => 'Portugués', 'Reino Unido' => 'Inglés', 'Estados Unidos' => 'Inglés', 'Países Bajos' => 'Inglés'];
    $notas = ['Prefiere planta alta', 'Suele llegar tarde', 'Necesita cuna', 'Prefiere habitación tranquila'];
    $st = $db->prepare('INSERT INTO clientes (nombre, apellidos, dni_pasaporte, telefono, email, pais, idioma, observaciones) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    for ($i = 1; $i <= $numClientes; $i++) {
        $n = $nombres[mt_rand(0, count($nombres) - 1)];
        $a1 = $apellidos[mt_rand(0, count($apellidos) - 1)];
        $a2 = $apellidos[mt_rand(0, count($apellidos) - 1)];
        $sin_tildes = ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n',
            'Á' => 'A', 'É' => 'E', 'Í' => 'I', 'Ó' => 'O', 'Ú' => 'U', 'Ñ' => 'N'];
        $correo = strtolower(strtr($n . '.' . $a1, $sin_tildes)) . $i . '@example.com';
        $st->bindValue(1, $n); $st->bindValue(2, "$a1 $a2");
        $st->bindValue(3, 'ZZ' . str_pad($i, 7, '0', STR_PAD_LEFT));
        $st->bindValue(4, '+34 600 000 ' . str_pad($i % 1000, 3, '0', STR_PAD_LEFT));
        $pais = $paises[mt_rand(0, count($paises) - 1)];
        $st->bindValue(5, $correo); $st->bindValue(6, $pais);
        $st->bindValue(7, $idiomas[$pais]);
        $st->bindValue(8, ($i % 12 == 0) ? $notas[($i / 12) % count($notas)] : null);
        $st->execute(); $st->reset();
    }

    // ---------- Reservas: desde hace un año hasta dentro de 3 meses ----------
    $multiplicador = function ($fecha) use ($temporadas) {
        $resultado = 1.0;
        foreach ($temporadas as $t) {
            if ($fecha >= $t[1] && $fecha <= $t[2]) { $resultado = $t[3]; }   // gana la última (fiestas)
        }
        return $resultado;
    };
    // Suma (o resta, si es negativo) días a una fecha
    $suma_dias = fn($f, $n) => (new DateTime($f))->modify("$n day")->format('Y-m-d');

    $inicio = $suma_dias($hoy, -365);
    $limite = $suma_dias($hoy, 90);
    $canales = ['directo', 'directo', 'directo', 'web', 'web', 'web', 'web', 'agencia', 'agencia', 'telefono'];
    $st = $db->prepare('INSERT INTO reservas (habitacion_id, cliente_id, fecha_entrada, fecha_salida, num_huespedes, canal, estado, importe_total, fecha_creacion)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $ocupadas_hoy = [];
    $salidas_recientes = [];     // habitaciones con check-out en los últimos 2 días
    // Dos habitaciones en mantenimiento: no tienen estancias alrededor de hoy
    $bloqueadas = array_flip(array_slice(array_keys($habitaciones), 10, 2));
    $total_reservas = 0;

    foreach ($habitaciones as $id => $h) {
        $cursor = $suma_dias($inicio, mt_rand(0, 4));
        while ($cursor < $limite) {
            $m = $multiplicador($cursor);
            // Más huecos entre estancias en temporada baja, menos en alta
            $hueco = ($m < 1) ? mt_rand(0, 4) : (($m > 1.2) ? mt_rand(0, 1) : mt_rand(0, 2));
            $entrada = $suma_dias($cursor, $hueco);
            $noches = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 6, 7][mt_rand(0, 12)];
            $salida = $suma_dias($entrada, $noches);
            $cursor = $salida;
            if ($entrada >= $limite) { break; }
            if (isset($bloqueadas[$id]) && $entrada <= $suma_dias($hoy, 4) && $salida >= $suma_dias($hoy, -1)) { continue; }

            // Estado según el día de hoy
            if ($salida < $hoy) { $estado = 'check-out'; }
            elseif ($entrada <= $hoy && $hoy <= $salida && $entrada < $hoy) { $estado = 'check-in'; }
            elseif ($entrada == $hoy) { $estado = 'confirmada'; }
            else { $estado = 'confirmada'; }
            // Algunas reservas se cancelaron (no ocupan habitación)
            if (($estado == 'check-out' && mt_rand(1, 100) <= 7) || ($estado == 'confirmada' && $entrada > $hoy && mt_rand(1, 100) <= 9)) {
                $estado = 'cancelada';
            }
            if ($estado == 'check-in') { $ocupadas_hoy[$id] = true; }
            if ($estado == 'check-out' && $salida >= $suma_dias($hoy, -2)) { $salidas_recientes[$id] = $salida; }

            // Importe: suma de cada noche con el multiplicador de su temporada
            $importe = 0;
            for ($n = 0; $n < $noches; $n++) {
                $importe += round($h[0] * $multiplicador($suma_dias($entrada, $n)), 2);
            }
            $huespedes = ($h[2] == 'Individual') ? 1 : mt_rand(1, $h[1]);
            $anticipacion = mt_rand(1, 60);
            $st->bindValue(1, $id); $st->bindValue(2, mt_rand(1, $numClientes));
            $st->bindValue(3, $entrada); $st->bindValue(4, $salida); $st->bindValue(5, $huespedes);
            $st->bindValue(6, $canales[mt_rand(0, 9)]); $st->bindValue(7, $estado);
            $st->bindValue(8, round($importe, 2));
            $st->bindValue(9, $suma_dias($entrada, -$anticipacion) . ' ' . str_pad(mt_rand(8, 21), 2, '0', STR_PAD_LEFT) . ':' . str_pad(mt_rand(0, 59), 2, '0', STR_PAD_LEFT) . ':00');
            $st->execute(); $st->reset();
            $total_reservas++;
        }
    }

    // ---------- Estado actual de las habitaciones ----------
    foreach (array_keys($ocupadas_hoy) as $id) {
        $db->exec("UPDATE habitaciones SET estado = 'ocupada' WHERE id = $id");
    }
    // Algunas habitaciones recién desocupadas están sucias, con su parte de limpieza pendiente
    $sucias = 0;
    foreach ($salidas_recientes as $id => $salida) {
        if ($sucias >= 5 || isset($ocupadas_hoy[$id])) { continue; }
        $db->exec("UPDATE habitaciones SET estado = 'sucia' WHERE id = $id");
        $db->exec("INSERT INTO mantenimiento (habitacion_id, tipo, descripcion, prioridad, fecha_creacion)
                   VALUES ($id, 'limpieza', 'Limpieza completa tras la salida', 'media', '$salida 12:00:00')");
        $sucias++;
    }
    // ---------- Zonas comunes y cosas que se pueden estropear ----------
    $zonas = ['Recepción', 'Vestíbulo', 'Restaurante', 'Cocina', 'Piscina', 'Gimnasio', 'Terraza', 'Ascensor',
        'Escaleras', 'Pasillo planta 1', 'Pasillo planta 2', 'Pasillo planta 3', 'Pasillo planta 4',
        'Pasillo planta 5', 'Aseos comunes', 'Lavandería', 'Aparcamiento'];
    $st = $db->prepare('INSERT INTO zonas (nombre) VALUES (?)');
    foreach ($zonas as $z) { $st->bindValue(1, $z); $st->execute(); $st->reset(); }

    // categoría => [nombre, palabras con las que también se puede buscar]
    $elementos = [
        'Fontanería' => [['Grifo', 'agua gotea fuga'], ['Cisterna', 'agua inodoro wc váter'], ['Inodoro', 'wc váter atasco agua'],
            ['Ducha', 'agua alcachofa mampara'], ['Desagüe', 'atasco agua tubería'], ['Tubería', 'fuga agua humedad']],
        'Electricidad' => [['Bombilla', 'luz lámpara fundida'], ['Lámpara', 'luz'], ['Enchufe', 'corriente electricidad'],
            ['Interruptor', 'luz'], ['Cuadro eléctrico', 'diferencial apagón corriente']],
        'Climatización' => [['Aire acondicionado', 'frío calor clima temperatura'], ['Calefacción', 'calor radiador frío'],
            ['Termostato', 'temperatura clima'], ['Extractor', 'ventilación humo olor'], ['Caldera', 'agua caliente']],
        'Mobiliario' => [['Cama', 'somier colchón'], ['Colchón', 'cama'], ['Silla', 'asiento'], ['Mesa', 'escritorio'],
            ['Armario', 'puerta ropa'], ['Espejo', 'cristal roto'], ['Cortina', 'riel estor']],
        'Electrónica' => [['Televisión', 'tele mando señal'], ['Mando a distancia', 'pilas tele'], ['Teléfono', 'llamar línea'],
            ['Wifi', 'internet router conexión'], ['Caja fuerte', 'código seguridad'], ['Minibar', 'nevera frigorífico frío']],
        'Puertas y ventanas' => [['Puerta', 'cerradura bisagra'], ['Cerradura', 'llave tarjeta puerta'], ['Ventana', 'cristal cierre'],
            ['Persiana', 'atascada correa'], ['Balcón', 'puerta barandilla']],
        'Instalaciones comunes' => [['Ascensor', 'elevador atascado'], ['Bomba de la piscina', 'agua filtro depuradora'],
            ['Extintor', 'incendio seguridad'], ['Luz de emergencia', 'salida seguridad'], ['Máquina de gimnasio', 'cinta bicicleta pesas'],
            ['Suelo', 'baldosa resbala roto'], ['Pared o techo', 'humedad pintura grieta']],
    ];
    $st = $db->prepare('INSERT INTO elementos (nombre, categoria, palabras) VALUES (?, ?, ?)');
    foreach ($elementos as $categoria => $lista) {
        foreach ($lista as $e) {
            $st->bindValue(1, $e[0]); $st->bindValue(2, $categoria); $st->bindValue(3, $e[1]);
            $st->execute(); $st->reset();
        }
    }

    // Averías abiertas en zonas comunes
    foreach ([['Piscina', 'Bomba de la piscina', 'La depuradora hace ruido', 'media'],
              ['Ascensor', 'Ascensor', 'Se queda parado en la planta 2', 'alta'],
              ['Restaurante', 'Silla', 'Dos sillas con una pata suelta', 'baja']] as $a) {
        $db->exec("INSERT INTO mantenimiento (zona_id, elemento_id, tipo, descripcion, prioridad, fecha_creacion)
            SELECT z.id, e.id, 'averia', '$a[2]', '$a[3]', '" . $suma_dias($hoy, -1) . " 10:00:00'
            FROM zonas z, elementos e WHERE z.nombre = '$a[0]' AND e.nombre = '$a[1]'");
    }

    // Averías abiertas: las dos primeras bloquean su habitación, las demás no
    $ids = array_keys($habitaciones);
    $tareas = [
        [$ids[10], 'El aire acondicionado no enfría', 'urgente', true],
        [$ids[11], 'Fuga de agua en el baño', 'alta', true],
        [$ids[20], 'Bombilla fundida en el pasillo', 'baja', false],
        [$ids[21], 'La puerta del balcón roza', 'media', false],
        [$ids[22], 'Televisión sin señal', 'media', false],
    ];
    foreach ($tareas as $t) {
        $db->exec("INSERT INTO mantenimiento (habitacion_id, tipo, descripcion, prioridad, fecha_creacion)
                   VALUES ($t[0], 'averia', '$t[1]', '$t[2]', '" . $suma_dias($hoy, -1) . " 09:00:00')");
        if ($t[3]) { $db->exec("UPDATE habitaciones SET estado = 'mantenimiento' WHERE id = $t[0]"); }
    }
    // Historial de averías y limpiezas ya resueltas durante el último año
    $descripciones = ['Cambio de bombilla', 'Revisión del aire acondicionado', 'Reparación de cisterna',
        'Cerradura de la puerta', 'Persiana atascada', 'Mando de televisión', 'Grifo que gotea'];
    for ($i = 0; $i < 30; $i++) {
        $id = array_keys($habitaciones)[mt_rand(0, 49)];
        $creado = $suma_dias($hoy, -mt_rand(3, 360));
        $db->exec("INSERT INTO mantenimiento (habitacion_id, usuario_id, tipo, descripcion, prioridad, estado, fecha_creacion, fecha_resolucion)
                   VALUES ($id, 4, 'averia', '" . $descripciones[mt_rand(0, 6)] . "', '" . ['baja', 'media', 'alta'][mt_rand(0, 2)] . "', 'resuelto', '$creado 10:00:00', '" . $suma_dias($creado, mt_rand(0, 2)) . " 16:00:00')");
    }

    // ---------- Facturas de las estancias ya terminadas ----------
    // Numeración correlativa dentro de cada año. Las reservas de agencia se cobran a través de la plataforma
    $db->exec("INSERT INTO facturas (numero, reserva_id, cliente_id, fecha, base, iva, total, forma_pago)
        SELECT 'F' || strftime('%Y', fecha_salida) || '-' ||
                   printf('%05d', row_number() OVER (PARTITION BY strftime('%Y', fecha_salida) ORDER BY fecha_salida, id)),
               id, cliente_id, fecha_salida,
               round(importe_total / 1.10, 2), round(importe_total - round(importe_total / 1.10, 2), 2), importe_total,
               CASE WHEN canal = 'agencia' THEN 'plataforma'
                    WHEN id % 10 = 0 THEN 'efectivo'
                    WHEN id % 10 = 1 THEN 'transferencia'
                    ELSE 'tarjeta' END
        FROM reservas WHERE estado = 'check-out' AND importe_total > 0
        ORDER BY fecha_salida, id");

    $db->exec('COMMIT');
    $resumen = [
        'reservas' => $total_reservas,
        'ocupadas_hoy' => count($ocupadas_hoy),
        'sucias' => $sucias,
        'en_mantenimiento' => 2,
    ];
    $db->close();
    return $resumen;
}

// Si se ejecuta por consola (php servicios/001-instalar.php)
if (PHP_SAPI === 'cli' && realpath($_SERVER['SCRIPT_FILENAME']) === __FILE__) {
    $inicio = microtime(true);
    $resultado = instalar_base(in_array('--forzar', $argv));
    if ($resultado === false) {
        echo "La base de datos ya existe. Usa --forzar para crearla de nuevo.\n";
    } else {
        echo 'Base de datos creada en ' . round(microtime(true) - $inicio, 2) . " s\n";
        echo $resultado['reservas'] . ' reservas, ' . $resultado['ocupadas_hoy'] . ' habitaciones ocupadas hoy, ' . $resultado['sucias'] . " sucias\n";
        echo 'Contraseña de todos los usuarios de ejemplo: ' . CONTRASENA_DEMO . "\n";
    }
}
