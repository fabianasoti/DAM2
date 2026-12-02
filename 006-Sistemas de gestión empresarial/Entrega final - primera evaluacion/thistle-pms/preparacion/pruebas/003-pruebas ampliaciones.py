# Pruebas de las ampliaciones: cambio de habitación, modificar reservas, reservas desde la habitación,
# y averías en zonas comunes con catálogo de objetos.
# Arranca el servidor de PHP sobre una copia temporal del proyecto.
# Uso:  python3 "003-pruebas ampliaciones.py"   (desde la carpeta de las pruebas; RUTA_PROYECTO si no está al lado)
import datetime, http.cookiejar, json, os, shutil, signal, socket, sqlite3, subprocess, sys, tempfile, threading, time
import urllib.error, urllib.parse, urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
PROYECTO = os.environ.get("RUTA_PROYECTO", os.path.normpath(os.path.join(AQUI, "..", "..", "proyecto")))
PUERTO = 8096
BASE = "http://127.0.0.1:%d/" % PUERTO
HOY = datetime.date.today()
OK = [0, 0]


def dia(n):
    return (HOY + datetime.timedelta(days=n)).isoformat()


def comprobar(condicion, texto, detalle=""):
    OK[1] += 1
    OK[0] += bool(condicion)
    print(("OK    " if condicion else "FALLO ") + texto + ((" -> " + str(detalle)) if detalle != "" else ""))


def cliente(email):
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def pedir(ruta, datos=None):
        req = urllib.request.Request(BASE + ruta, data=None if datos is None else json.dumps(datos).encode(),
                                     headers={} if datos is None else {"Content-Type": "application/json"})
        try:
            with op.open(req, timeout=60) as r:
                return r.status, json.loads(r.read())
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read())

    codigo, r = pedir("api/002-sesion.php?accion=login", {"email": email + "@cardomarino.example", "password": "Thistle2026!"})
    assert codigo == 200, (email, codigo, r)
    return pedir


def main():
    carpeta = os.path.join(tempfile.mkdtemp(), "app")
    shutil.copytree(PROYECTO, carpeta, ignore=shutil.ignore_patterns("*.db", "exportaciones", "pruebas"))
    with socket.socket() as s:
        if s.connect_ex(("127.0.0.1", PUERTO)) == 0:
            sys.exit("Puerto %d ocupado" % PUERTO)
    ext = os.environ.get("SQLITE_EXT")
    servidor = subprocess.Popen(["php"] + (["-d", "extension=" + ext] if ext else []) + ["-S", "127.0.0.1:%d" % PUERTO, "-t", carpeta],
                                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True,
                                env=dict(os.environ, PHP_CLI_SERVER_WORKERS="8"))
    time.sleep(1.2)
    try:
        pruebas(carpeta)
    finally:
        os.killpg(servidor.pid, signal.SIGTERM)
        shutil.rmtree(os.path.dirname(carpeta), ignore_errors=True)
    print("\nRESULTADO: %d de %d comprobaciones correctas" % (OK[0], OK[1]))
    sys.exit(0 if OK[0] == OK[1] else 1)


def pruebas(carpeta):
    rec = cliente("sergio.molina")
    admin = cliente("lucia.ferrer")
    limpieza = cliente("rosa.delgado")
    mant = cliente("pablo.navarro")
    ruta_bd = os.path.join(carpeta, "data", "003-thistle.db")

    def sql(consulta, valores=(), escribir=False):
        c = sqlite3.connect(ruta_bd)
        try:
            c.execute("PRAGMA foreign_keys=ON")
            filas = c.execute(consulta, valores).fetchall()
            if escribir:
                c.commit()
            return filas
        finally:
            c.close()    # también si la base rechaza la orden: así no queda bloqueada

    def uno(consulta, valores=()):
        f = sql(consulta, valores)
        return f[0] if f else None

    # Habitaciones de prueba: disponibles y dobles/suites, sin reservas en las fechas que se usan
    habs = [f[0] for f in sql("SELECT id FROM habitaciones WHERE estado='disponible' AND capacidad >= 2 ORDER BY id")]
    individual = uno("SELECT id FROM habitaciones WHERE capacidad=1 ORDER BY id")[0]
    sql("UPDATE habitaciones SET estado='disponible' WHERE id=?", (individual,), True)
    for h in habs[:8] + [individual]:
        sql("UPDATE reservas SET estado='cancelada' WHERE habitacion_id=? AND estado<>'cancelada' AND fecha_salida > ?", (h, dia(-1)), True)
    a, b, c_, d, e, f, g, i = habs[:8]
    cli = uno("SELECT id FROM clientes ORDER BY id")[0]

    def crear(hab, desde, hasta, huespedes=2):
        codigo, r = rec("api/005-reservas.php?accion=crear", {"habitacion_id": hab, "cliente_id": cli, "fecha_entrada": desde,
                                                              "fecha_salida": hasta, "num_huespedes": huespedes, "canal": "web"})
        assert codigo == 201, r
        return r["id"], r["importe"]

    def reserva(rid):
        return uno("SELECT habitacion_id, fecha_entrada, fecha_salida, importe_total, estado, num_huespedes, canal FROM reservas WHERE id=?", (rid,))

    def modificar(rid, **datos):
        return rec("api/005-reservas.php?accion=modificar", dict(datos, id=rid))

    print("== Cambiar de habitación ==")
    r1, imp1 = crear(a, dia(10), dia(13))
    codigo, s = rec("api/005-reservas.php?accion=simular&id=%d&habitacion_id=%d" % (r1, b))
    comprobar(codigo == 200 and s["importe_actual"] == imp1 and s["importe_nuevo"] > 0 and not s["cambia_fechas"], "simular devuelve precio actual y nuevo",
              "%s -> %s" % (s.get("importe_actual"), s.get("importe_nuevo")))
    comprobar(reserva(r1)[0] == a, "simular no cambia nada")
    codigo, m = modificar(r1, habitacion_id=b)
    comprobar(codigo == 200 and reserva(r1)[0] == b and reserva(r1)[3] == imp1, "cambiar manteniendo el precio", m)
    sql("UPDATE habitaciones SET precio_noche = precio_noche + 40 WHERE id=?", (c_,), True)
    esperado = rec("api/005-reservas.php?accion=simular&id=%d&habitacion_id=%d" % (r1, c_))[1]["importe_nuevo"]
    codigo, m = modificar(r1, habitacion_id=c_, recalcular=True)
    comprobar(codigo == 200 and reserva(r1)[3] == esperado and esperado > imp1, "cambiar recalculando el precio", "%s -> %s" % (imp1, esperado))

    codigo, m = modificar(r1, habitacion_id=individual)
    comprobar(codigo == 409 and "como máximo" in m["error"], "habitación con menos capacidad: rechazado", m.get("error"))
    r2, _ = crear(d, dia(11), dia(12))
    codigo, m = modificar(r1, habitacion_id=d)
    comprobar(codigo == 409 and "ya está reservada" in m["error"], "habitación ocupada en esas fechas: rechazado", m.get("error"))
    sql("UPDATE habitaciones SET estado='mantenimiento' WHERE id=?", (e,), True)
    codigo, m = modificar(r1, habitacion_id=e)
    comprobar(codigo == 409 and "avería" in m["error"], "habitación bloqueada por avería: rechazado", m.get("error"))
    sql("UPDATE habitaciones SET estado='disponible' WHERE id=?", (e,), True)
    comprobar(reserva(r1)[0] == c_, "tras los rechazos la reserva sigue donde estaba")
    comprobar(modificar(99999, habitacion_id=b)[0] == 404, "reserva inexistente: 404")
    comprobar(limpieza("api/005-reservas.php?accion=modificar", {"id": r1, "habitacion_id": b})[0] == 403, "limpieza no puede cambiar reservas")
    comprobar(uno("SELECT COUNT(*) FROM auditoria WHERE accion='cambiar habitación'")[0] == 2, "cada cambio queda en la auditoría")

    print("\n== Cambiar de habitación con el huésped dentro ==")
    r3, _ = crear(f, dia(0), dia(3))
    comprobar(rec("api/005-reservas.php?accion=estado", {"id": r3, "estado": "check-in"})[0] == 200, "preparado: reserva con check-in")
    sql("UPDATE habitaciones SET estado='sucia' WHERE id=?", (g,), True)
    codigo, m = modificar(r3, habitacion_id=g)
    comprobar(codigo == 409 and "no está disponible" in m["error"], "la habitación nueva debe estar disponible", m.get("error"))
    sql("UPDATE habitaciones SET estado='disponible' WHERE id=?", (g,), True)
    codigo, m = modificar(r3, habitacion_id=g)
    estados = (uno("SELECT estado FROM habitaciones WHERE id=?", (f,))[0], uno("SELECT estado FROM habitaciones WHERE id=?", (g,))[0])
    comprobar(codigo == 200 and estados == ("sucia", "ocupada"), "la antigua queda sucia y la nueva ocupada", estados)
    comprobar(uno("SELECT COUNT(*) FROM mantenimiento WHERE habitacion_id=? AND tipo='limpieza' AND estado<>'resuelto'", (f,))[0] == 1, "se crea el parte de limpieza")
    codigo, m = modificar(r3, fecha_entrada=dia(1))
    comprobar(codigo == 409 and "ya ha entrado" in m["error"], "con check-in no se cambia la fecha de entrada", m.get("error"))
    codigo, m = modificar(r3, fecha_salida=dia(5))
    comprobar(codigo == 200 and reserva(r3)[2] == dia(5), "con check-in sí se puede alargar la estancia")

    print("\n== Modificar datos de la reserva ==")
    r4, imp4 = crear(i, dia(20), dia(22))
    codigo, m = modificar(r4, fecha_salida=dia(24))
    comprobar(codigo == 200 and reserva(r4)[3] > imp4, "al cambiar fechas, sin indicar tarifa, se recalcula el importe", "%s -> %s" % (imp4, reserva(r4)[3]))
    previo = reserva(r4)[3]
    s = rec("api/005-reservas.php?accion=simular&id=%d&fecha_entrada=%s&fecha_salida=%s" % (r4, dia(21), dia(26)))[1]
    comprobar(s["cambia_fechas"] and not s["cambia_habitacion"] and (s["entrada_actual"], s["entrada_nueva"]) == (dia(20), dia(21))
              and s["importe_actual"] == previo and s["importe_nuevo"] != previo, "simular un cambio de fechas devuelve fechas y las dos tarifas",
              "%s / %s" % (s.get("importe_actual"), s.get("importe_nuevo")))
    codigo, m = modificar(r4, fecha_entrada=dia(21), fecha_salida=dia(26), recalcular=False)
    comprobar(codigo == 200 and reserva(r4)[1:4] == (dia(21), dia(26), previo), "cambiar fechas manteniendo el precio", m)
    codigo, m = modificar(r4, fecha_entrada=dia(20), fecha_salida=dia(26), recalcular=True)
    comprobar(codigo == 200 and reserva(r4)[3] == m["importe"] and m["importe"] != previo, "cambiar fechas recalculando el precio", "%s -> %s" % (previo, m.get("importe")))
    previo = reserva(r4)[3]
    modificar(r4, canal="web", recalcular=True)
    comprobar(reserva(r4)[3] == previo, "sin cambiar habitación ni fechas el precio no se toca")
    codigo, m = modificar(r4, num_huespedes=1, canal="agencia")
    comprobar(codigo == 200 and reserva(r4)[5:] == (1, "agencia"), "cambiar huéspedes y canal")
    comprobar(modificar(r4, fecha_salida=dia(19))[0] == 409, "salida anterior a la entrada: rechazado")
    comprobar(modificar(r4, fecha_entrada=dia(-2))[0] == 409, "entrada en el pasado: rechazado")
    comprobar(modificar(r4, fecha_salida=dia(60))[0] == 409, "más de 30 noches: rechazado")
    comprobar(modificar(r4, canal="paloma")[0] == 409, "canal inventado: rechazado")
    comprobar(modificar(r4, num_huespedes=0)[0] == 409, "cero huéspedes: rechazado")
    rec("api/005-reservas.php?accion=estado", {"id": r4, "estado": "cancelada"})
    codigo, m = modificar(r4, num_huespedes=2)
    comprobar(codigo == 409 and "ya no se puede modificar" in m["error"], "una reserva cancelada no se modifica", m.get("error"))
    rec("api/005-reservas.php?accion=estado", {"id": r3, "estado": "check-out"})
    comprobar(modificar(r3, num_huespedes=1)[0] == 409, "una reserva con check-out no se modifica (ya tiene factura)")
    ver = rec("api/005-reservas.php?accion=ver&id=%d" % r1)[1]["reserva"]
    comprobar(ver["modificable"] is True, "el detalle indica si se puede modificar")

    # Dos recepcionistas mueven a la vez dos reservas a la misma habitación libre
    sql("UPDATE reservas SET estado='cancelada' WHERE id IN (?, ?)", (r1, r2), True)
    x, _ = crear(a, dia(30), dia(33))
    y, _ = crear(b, dia(31), dia(34))
    otros = [cliente("sergio.molina"), cliente("irene.campos")]
    codigos = []
    hilos = [threading.Thread(target=lambda p, r: codigos.append(p("api/005-reservas.php?accion=modificar", {"id": r, "habitacion_id": e})[0]), args=(p, r))
             for p, r in zip(otros, (x, y))]
    [h.start() for h in hilos]
    [h.join() for h in hilos]
    comprobar(sorted(codigos) == [200, 409], "dos cambios simultáneos a la misma habitación: solo uno", sorted(codigos))

    print("\n== Reservas desde la habitación ==")
    codigo, h = rec("api/005-reservas.php?accion=habitacion&habitacion_id=%d" % e)
    comprobar(codigo == 200 and len(h["reservas"]) == 1 and h["reservas"][0]["estado"] == "confirmada", "lista las reservas próximas de la habitación", len(h["reservas"]))
    comprobar(all(x_["estado"] in ("confirmada", "check-in") and x_["fecha_salida"] >= dia(0) for x_ in h["reservas"]), "no muestra pasadas ni canceladas")
    comprobar(mant("api/005-reservas.php?accion=habitacion&habitacion_id=%d" % e)[0] == 403, "mantenimiento no ve las reservas")

    print("\n== Averías en zonas y catálogo de objetos ==")
    codigo, cat = limpieza("api/007-mantenimiento.php?accion=catalogo")
    comprobar(codigo == 200 and len(cat["zonas"]) == 17 and len(cat["elementos"]) == 41 and len(cat["habitaciones"]) == 50,
              "catálogo: zonas, objetos y habitaciones (cualquier empleado)", "%d zonas, %d objetos" % (len(cat["zonas"]), len(cat["elementos"])))
    zona = next(z["id"] for z in cat["zonas"] if z["nombre"] == "Piscina")
    grifo = next(x_["id"] for x_ in cat["elementos"] if x_["nombre"] == "Grifo")
    antes = sql("SELECT id, estado FROM habitaciones ORDER BY id")

    def averia(**datos):
        base = {"habitacion_id": 0, "zona_id": 0, "elemento_id": 0, "descripcion": "", "prioridad": "media"}
        return limpieza("api/007-mantenimiento.php?accion=crear", dict(base, **datos))

    codigo, r = averia(zona_id=zona, elemento_id=grifo, prioridad="urgente")
    id_zona = r.get("id")
    comprobar(codigo == 201 and r["estado_habitacion"] is None, "avería urgente en una zona común", r)
    comprobar(uno("SELECT descripcion, habitacion_id FROM mantenimiento WHERE id=?", (id_zona,)) == ("Grifo", None), "sin aclaraciones, la descripción es el objeto")
    comprobar(sql("SELECT id, estado FROM habitaciones ORDER BY id") == antes, "una avería de zona no cambia ninguna habitación")
    codigo, r = averia(habitacion_id=a, elemento_id=grifo, descripcion="Gotea el del lavabo", prioridad="baja")
    comprobar(codigo == 201 and uno("SELECT descripcion, elemento_id FROM mantenimiento WHERE id=?", (r["id"],)) == ("Gotea el del lavabo", grifo),
              "habitación con objeto y aclaraciones")
    comprobar(averia(zona_id=zona, descripcion="Huele mal")[0] == 201, "solo con aclaraciones, sin objeto de la lista")
    comprobar(averia(habitacion_id=a, zona_id=zona, elemento_id=grifo)[0] == 400, "habitación y zona a la vez: rechazado")
    comprobar(averia(elemento_id=grifo)[0] == 400, "sin habitación ni zona: rechazado")
    comprobar(averia(zona_id=zona)[0] == 400, "sin objeto ni descripción: rechazado")
    comprobar(averia(zona_id=999, elemento_id=grifo)[0] == 404, "zona inexistente: 404")
    comprobar(averia(zona_id=zona, elemento_id=999)[0] == 404, "objeto inexistente: 404")
    codigo, lista = mant("api/007-mantenimiento.php?tipo=averia")
    fila = next(p for p in lista["partes"] if p["id"] == id_zona)
    comprobar(fila["zona"] == "Piscina" and fila["habitacion"] is None and fila["elemento"] == "Grifo", "la lista muestra la zona y el objeto")
    comprobar(any(p["habitacion"] for p in lista["partes"]), "y sigue mostrando las de habitaciones")
    codigo, r = mant("api/007-mantenimiento.php?accion=resolver", {"id": id_zona})
    comprobar(codigo == 200 and r["estado_habitacion"] is None, "mantenimiento resuelve un parte de zona", r)
    for texto, columnas, valores in (("la base de datos impide habitación y zona a la vez", "habitacion_id, zona_id, tipo", (a, zona, "averia")),
                                     ("la base de datos impide un parte sin lugar", "tipo", ("averia",)),
                                     ("la base de datos impide una limpieza de zona", "zona_id, tipo", (zona, "limpieza"))):
        try:
            sql("INSERT INTO mantenimiento (%s, descripcion) VALUES (%s, 'x')" % (columnas, ",".join("?" * len(valores))), valores, True)
            comprobar(False, texto)
        except sqlite3.IntegrityError:
            comprobar(True, texto)
    comprobar(admin("api/008-kpis.php")[0] == 200, "el dashboard sigue respondiendo con partes de zonas")


main()
