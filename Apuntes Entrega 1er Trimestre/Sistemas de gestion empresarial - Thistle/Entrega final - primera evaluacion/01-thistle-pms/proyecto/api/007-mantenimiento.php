<?php
// Partes de mantenimiento (averías) y de limpieza
//   GET  007-mantenimiento.php?tipo=averia|limpieza&estado=abiertos|resuelto
//   GET  007-mantenimiento.php?accion=catalogo     habitaciones, zonas y cosas que se pueden estropear
//   POST 007-mantenimiento.php?accion=crear     {habitacion_id o zona_id, elemento_id, descripcion, prioridad}     (avería)
//   POST 007-mantenimiento.php?accion=asignar   {id}      el usuario se asigna el parte y lo pone en proceso
//   POST 007-mantenimiento.php?accion=resolver  {id}
//
// Quién puede qué:
//   averías:   las ven admin, recepcion y mantenimiento; las resuelven admin y mantenimiento
//   limpieza:  la ven admin, recepcion y limpieza;       la resuelven admin y limpieza
//   cualquier empleado puede avisar de una avería

require_once '001-comun.php';

$usuario = exigir_rol(['admin', 'recepcion', 'mantenimiento', 'limpieza']);
$db = abrir_bd();
$accion = $_GET['accion'] ?? 'lista';

$ROLES_VER = ['averia' => ['admin', 'recepcion', 'mantenimiento'], 'limpieza' => ['admin', 'recepcion', 'limpieza']];
$ROLES_TRABAJAR = ['averia' => ['admin', 'mantenimiento'], 'limpieza' => ['admin', 'limpieza']];

function rechazar($db, $mensaje, $codigo = 409) {
    $db->exec('ROLLBACK');
    fallar($mensaje, $codigo);
}

// Tras resolver un parte, decide en qué estado queda la habitación
function actualizar_habitacion($db, $habitacion_id) {
    $habitacion = consultar_uno($db, 'SELECT estado FROM habitaciones WHERE id = ?', [$habitacion_id]);
    if ($habitacion['estado'] === 'ocupada') { return; }    // con huésped dentro no se cambia
    $averias = consultar_uno($db, "SELECT COUNT(*) AS n FROM mantenimiento
        WHERE habitacion_id = ? AND tipo = 'averia' AND estado <> 'resuelto' AND prioridad IN ('alta', 'urgente')", [$habitacion_id])['n'];
    $limpiezas = consultar_uno($db, "SELECT COUNT(*) AS n FROM mantenimiento
        WHERE habitacion_id = ? AND tipo = 'limpieza' AND estado <> 'resuelto'", [$habitacion_id])['n'];
    if ($averias > 0) { $nuevo = 'mantenimiento'; }
    elseif ($limpiezas > 0) { $nuevo = 'sucia'; }
    else { $nuevo = 'disponible'; }
    ejecutar($db, 'UPDATE habitaciones SET estado = ? WHERE id = ?', [$nuevo, $habitacion_id]);
}

// ---------- Catálogo para el formulario de avería (lo puede pedir cualquier empleado) ----------
if ($accion === 'catalogo') {
    responder(['ok' => true,
        'habitaciones' => consultar($db, 'SELECT id, numero, tipo FROM habitaciones ORDER BY numero'),
        'zonas' => consultar($db, 'SELECT id, nombre FROM zonas ORDER BY id'),
        'elementos' => consultar($db, 'SELECT id, nombre, categoria, palabras FROM elementos ORDER BY categoria, nombre')]);
}

// ---------- Lista ----------
if ($accion === 'lista') {
    $tipo = $_GET['tipo'] ?? 'averia';
    if (!isset($ROLES_VER[$tipo])) { fallar('Tipo no válido'); }
    exigir_rol($ROLES_VER[$tipo]);
    $condicion = ($_GET['estado'] ?? 'abiertos') === 'resuelto' ? "m.estado = 'resuelto'" : "m.estado <> 'resuelto'";
    $partes = consultar($db, "SELECT m.id, m.habitacion_id, m.zona_id, h.numero AS habitacion, z.nombre AS zona,
            e.nombre AS elemento, m.tipo, m.descripcion, m.prioridad, m.estado,
            m.fecha_creacion, m.fecha_resolucion, u.nombre AS asignado, m.usuario_id
        FROM mantenimiento m
        LEFT JOIN habitaciones h ON h.id = m.habitacion_id
        LEFT JOIN zonas z ON z.id = m.zona_id
        LEFT JOIN elementos e ON e.id = m.elemento_id
        LEFT JOIN usuarios u ON u.id = m.usuario_id
        WHERE m.tipo = ? AND $condicion
        ORDER BY CASE m.prioridad WHEN 'urgente' THEN 0 WHEN 'alta' THEN 1 WHEN 'media' THEN 2 ELSE 3 END, m.fecha_creacion DESC
        LIMIT 200", [$tipo]);
    $puede = in_array($usuario['rol'], $ROLES_TRABAJAR[$tipo]);
    responder(['ok' => true, 'partes' => $partes, 'puede_trabajar' => $puede, 'yo' => $usuario['id']]);
}

// ---------- Avisar de una avería: en una habitación o en una zona común ----------
if ($accion === 'crear') {
    exigir_post();
    $d = entrada();
    $habitacion_id = (int)($d['habitacion_id'] ?? 0);
    $zona_id = (int)($d['zona_id'] ?? 0);
    $elemento_id = (int)($d['elemento_id'] ?? 0);
    $descripcion = trim((string)($d['descripcion'] ?? ''));
    $prioridad = $d['prioridad'] ?? '';

    if (($habitacion_id > 0) === ($zona_id > 0)) { fallar('Elige una habitación o una zona (solo una de las dos)'); }
    if (strlen($descripcion) > 200) { fallar('Las aclaraciones no pueden pasar de 200 caracteres'); }
    if ($elemento_id === 0 && $descripcion === '') { fallar('Elige qué se ha estropeado o describe la avería'); }
    if (!in_array($prioridad, ['baja', 'media', 'alta', 'urgente'])) { fallar('La prioridad no es válida'); }

    empezar_transaccion($db);
    try {
        if ($habitacion_id > 0) {
            $habitacion = consultar_uno($db, 'SELECT id, numero FROM habitaciones WHERE id = ?', [$habitacion_id]);
            if ($habitacion === null) { rechazar($db, 'La habitación no existe', 404); }
            $lugar = 'habitación ' . $habitacion['numero'];
        } else {
            $zona = consultar_uno($db, 'SELECT nombre FROM zonas WHERE id = ?', [$zona_id]);
            if ($zona === null) { rechazar($db, 'La zona no existe', 404); }
            $lugar = $zona['nombre'];
        }
        if ($elemento_id > 0) {
            $elemento = consultar_uno($db, 'SELECT nombre FROM elementos WHERE id = ?', [$elemento_id]);
            if ($elemento === null) { rechazar($db, 'El elemento no existe', 404); }
            // Sin aclaraciones, la descripción es el nombre de lo que se ha estropeado
            if ($descripcion === '') { $descripcion = $elemento['nombre']; }
        }

        ejecutar($db, "INSERT INTO mantenimiento (habitacion_id, zona_id, elemento_id, tipo, descripcion, prioridad) VALUES (?, ?, ?, 'averia', ?, ?)",
            [$habitacion_id ?: null, $zona_id ?: null, $elemento_id ?: null, $descripcion, $prioridad]);
        $id = $db->lastInsertRowID();

        // Solo las habitaciones cambian de estado: una avería alta o urgente las bloquea
        $estado = null;
        if ($habitacion_id > 0) {
            actualizar_habitacion($db, $habitacion_id);
            $estado = consultar_uno($db, 'SELECT estado FROM habitaciones WHERE id = ?', [$habitacion_id])['estado'];
        }
        auditar($db, 'crear avería', $lugar . ', ' . $prioridad);
        $db->exec('COMMIT');
        responder(['ok' => true, 'id' => $id, 'estado_habitacion' => $estado], 201);
    } catch (Exception $error) {
        $db->exec('ROLLBACK');
        fallar(mensaje_error($error), 409);
    }
}

// ---------- Asignarse o resolver un parte ----------
if ($accion === 'asignar' || $accion === 'resolver') {
    exigir_post();
    $id = (int)(entrada()['id'] ?? 0);

    empezar_transaccion($db);
    try {
        $parte = consultar_uno($db, 'SELECT * FROM mantenimiento WHERE id = ?', [$id]);
        if ($parte === null) { rechazar($db, 'El parte no existe', 404); }
        if (!in_array($usuario['rol'], $ROLES_TRABAJAR[$parte['tipo']])) {
            rechazar($db, 'Tu rol no puede trabajar en partes de ' . ($parte['tipo'] === 'averia' ? 'averías' : 'limpieza'), 403);
        }
        if ($parte['estado'] === 'resuelto') { rechazar($db, 'Este parte ya está resuelto'); }

        if ($accion === 'asignar') {
            ejecutar($db, "UPDATE mantenimiento SET usuario_id = ?, estado = 'en_proceso' WHERE id = ?", [$usuario['id'], $id]);
        } else {
            ejecutar($db, "UPDATE mantenimiento SET estado = 'resuelto', usuario_id = COALESCE(usuario_id, ?), fecha_resolucion = CURRENT_TIMESTAMP WHERE id = ?",
                [$usuario['id'], $id]);
            if ($parte['habitacion_id'] !== null) { actualizar_habitacion($db, $parte['habitacion_id']); }
        }
        auditar($db, $accion . ' ' . $parte['tipo'], 'parte ' . $id);
        // Los partes de zonas comunes no tienen habitación
        $habitacion = consultar_uno($db, 'SELECT estado FROM habitaciones WHERE id = ?', [$parte['habitacion_id']]);
        $estado = $habitacion['estado'] ?? null;
        $db->exec('COMMIT');
        responder(['ok' => true, 'estado_habitacion' => $estado]);
    } catch (Exception $error) {
        $db->exec('ROLLBACK');
        fallar(mensaje_error($error), 409);
    }
}

fallar('Acción no válida', 404);
