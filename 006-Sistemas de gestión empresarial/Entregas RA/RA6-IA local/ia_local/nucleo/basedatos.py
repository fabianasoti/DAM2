# Base de datos SQLite de un proyecto: preguntas/respuestas, valoraciones del chat y progreso.
#
# Estados de una pregunta/respuesta:
#   pendiente  -> recién generada, sin revisar (se usa para entrenar)
#   aprobado   -> el usuario le ha dado 👍 (se usa para entrenar)
#   descartado -> el usuario le ha dado 👎 (NO se usa para entrenar)
import json
import sqlite3
from contextlib import contextmanager

from .rutas import ErrorUsuario
from .texto import normalizar

ESTADOS = ("pendiente", "aprobado", "descartado")

ESQUEMA = """
CREATE TABLE IF NOT EXISTS qa (
    id        INTEGER PRIMARY KEY,
    pregunta  TEXT NOT NULL,
    respuesta TEXT NOT NULL,
    clave     TEXT NOT NULL UNIQUE,            -- pregunta normalizada, para evitar duplicados
    fuente    TEXT,
    origen    TEXT NOT NULL DEFAULT 'generado', -- generado | subido | chat | correccion
    estado    TEXT NOT NULL DEFAULT 'pendiente',
    creado    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS fragmentos (hash TEXT PRIMARY KEY);   -- fragmentos ya procesados
CREATE TABLE IF NOT EXISTS valoraciones (
    id         INTEGER PRIMARY KEY,
    pregunta   TEXT NOT NULL,
    respuesta  TEXT NOT NULL,
    valoracion INTEGER NOT NULL,                -- 1 = 👍, -1 = 👎
    correccion TEXT,
    modelo     TEXT,
    fuentes    TEXT,
    creado     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
"""


@contextmanager
def conexion(proyecto):
    con = sqlite3.connect(proyecto.db)
    con.row_factory = sqlite3.Row
    con.executescript(ESQUEMA)
    try:
        yield con
        con.commit()
    finally:
        con.close()


# ---------- Preguntas y respuestas ----------

def guardar_qa(proyecto, pregunta, respuesta, fuente="", origen="generado",
               estado="pendiente", sobrescribir=False):
    # Devuelve True si se ha creado una pregunta nueva.
    # Si ya existía, solo cambia su estado (y su respuesta si sobrescribir=True).
    pregunta, respuesta = pregunta.strip(), respuesta.strip()
    clave = normalizar(pregunta)
    if not clave or not respuesta:
        return False
    with conexion(proyecto) as con:
        existente = con.execute("SELECT id FROM qa WHERE clave = ?", (clave,)).fetchone()
        if existente is None:
            con.execute(
                "INSERT INTO qa (pregunta, respuesta, clave, fuente, origen, estado) VALUES (?,?,?,?,?,?)",
                (pregunta, respuesta, clave, fuente, origen, estado))
            return True
        if sobrescribir:
            con.execute("UPDATE qa SET respuesta = ?, estado = ?, origen = ? WHERE id = ?",
                        (respuesta, estado, origen, existente["id"]))
        elif estado != "pendiente":
            con.execute("UPDATE qa SET estado = ? WHERE id = ?", (estado, existente["id"]))
        return False


def listar_qa(proyecto, estado=None, texto="", limite=20, desplazamiento=0):
    condiciones, parametros = [], []
    if estado in ESTADOS:
        condiciones.append("estado = ?")
        parametros.append(estado)
    if texto:
        condiciones.append("(pregunta LIKE ? OR respuesta LIKE ?)")
        parametros += ["%" + texto + "%"] * 2
    donde = ("WHERE " + " AND ".join(condiciones)) if condiciones else ""
    with conexion(proyecto) as con:
        total = con.execute("SELECT COUNT(*) FROM qa " + donde, parametros).fetchone()[0]
        filas = con.execute(
            "SELECT id, pregunta, respuesta, fuente, origen, estado FROM qa " + donde +
            " ORDER BY id DESC LIMIT ? OFFSET ?", parametros + [limite, desplazamiento]).fetchall()
    return total, [dict(f) for f in filas]


def contar_qa(proyecto):
    with conexion(proyecto) as con:
        filas = con.execute("SELECT estado, COUNT(*) AS n FROM qa GROUP BY estado").fetchall()
    cuentas = {estado: 0 for estado in ESTADOS}
    cuentas.update({f["estado"]: f["n"] for f in filas})
    return cuentas


def cambiar_qa(proyecto, id_qa, estado=None, pregunta=None, respuesta=None):
    with conexion(proyecto) as con:
        fila = con.execute("SELECT * FROM qa WHERE id = ?", (id_qa,)).fetchone()
        if fila is None:
            raise ErrorUsuario("Esa pregunta no existe")
        nueva_pregunta = (pregunta if pregunta is not None else fila["pregunta"]).strip()
        nueva_respuesta = (respuesta if respuesta is not None else fila["respuesta"]).strip()
        nuevo_estado = estado if estado is not None else fila["estado"]
        if nuevo_estado not in ESTADOS:
            raise ErrorUsuario("Estado no válido")
        if not nueva_pregunta or not nueva_respuesta:
            raise ErrorUsuario("La pregunta y la respuesta no pueden estar vacías")
        try:
            con.execute("UPDATE qa SET pregunta=?, respuesta=?, clave=?, estado=? WHERE id=?",
                        (nueva_pregunta, nueva_respuesta, normalizar(nueva_pregunta), nuevo_estado, id_qa))
        except sqlite3.IntegrityError:
            raise ErrorUsuario("Ya existe otra pregunta igual")


def dataset_entrenamiento(proyecto):
    # Todo lo que no se ha descartado: es lo que verá el modelo al afinarse
    with conexion(proyecto) as con:
        filas = con.execute(
            "SELECT pregunta, respuesta FROM qa WHERE estado != 'descartado' ORDER BY id").fetchall()
    return [{"question": f["pregunta"], "answer": f["respuesta"]} for f in filas]


# ---------- Fragmentos procesados (para poder reanudar la generación) ----------

def fragmento_procesado(proyecto, hash_fragmento):
    with conexion(proyecto) as con:
        return con.execute("SELECT 1 FROM fragmentos WHERE hash = ?", (hash_fragmento,)).fetchone() is not None


def marcar_fragmento(proyecto, hash_fragmento):
    with conexion(proyecto) as con:
        con.execute("INSERT OR IGNORE INTO fragmentos (hash) VALUES (?)", (hash_fragmento,))


# ---------- Valoraciones del chat ----------

def registrar_valoracion(proyecto, pregunta, respuesta, valoracion, correccion="", modelo="", fuentes=()):
    # 👍 -> la pareja pregunta/respuesta se aprueba y entrará en el próximo afinado.
    # 👎 -> se registra; si el usuario escribe la respuesta correcta, esa pareja se aprueba.
    if valoracion not in (1, -1):
        raise ErrorUsuario("Valoración no válida")
    correccion = (correccion or "").strip()
    with conexion(proyecto) as con:
        con.execute(
            "INSERT INTO valoraciones (pregunta, respuesta, valoracion, correccion, modelo, fuentes) "
            "VALUES (?,?,?,?,?,?)",
            (pregunta, respuesta, valoracion, correccion, modelo, json.dumps(list(fuentes), ensure_ascii=False)))
    if valoracion == 1:
        guardar_qa(proyecto, pregunta, respuesta, origen="chat", estado="aprobado")
    elif correccion:
        guardar_qa(proyecto, pregunta, correccion, origen="correccion", estado="aprobado", sobrescribir=True)


def contar_valoraciones(proyecto):
    with conexion(proyecto) as con:
        filas = con.execute("SELECT valoracion, COUNT(*) AS n FROM valoraciones GROUP BY valoracion").fetchall()
    cuentas = {f["valoracion"]: f["n"] for f in filas}
    return {"positivas": cuentas.get(1, 0), "negativas": cuentas.get(-1, 0)}
