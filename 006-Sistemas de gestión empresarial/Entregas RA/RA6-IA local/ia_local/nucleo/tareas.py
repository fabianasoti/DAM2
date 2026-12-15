# Tareas largas en segundo plano (descargar, generar preguntas, afinar...) con progreso en directo.
# Solo se ejecuta una tarea a la vez. Cada tarea recibe un objeto `Tarea` con el que informa
# de su progreso; el gestor reenvía esa información a la web mediante la función `emitir`.
import collections
import inspect
import subprocess
import threading
import traceback

from .rutas import ErrorUsuario


class Cancelada(Exception):
    """La tarea se ha detenido a petición del usuario."""


class Tarea:
    def __init__(self, nombre, emitir, evento_cancelar):
        self.nombre = nombre
        self._emitir = emitir
        self._cancelar = evento_cancelar
        self.proceso = None     # subproceso en marcha (para poder detenerlo al cancelar)

    def progreso(self, porcentaje, mensaje=None):
        self._emitir({"tipo": "progreso", "progreso": round(max(0, min(100, porcentaje)), 1), "mensaje": mensaje})

    def log(self, texto):
        self._emitir({"tipo": "log", "linea": str(texto)})

    def metrica(self, **datos):
        self._emitir({"tipo": "metrica", **datos})

    def comprobar(self):
        # Las tareas llaman a esto de vez en cuando para poder detenerse
        if self._cancelar.is_set():
            raise Cancelada()

    def ejecutar(self, comando, cwd=None, al_recibir_linea=None):
        # Lanza un programa externo, copia su salida al log y lo detiene si se cancela la tarea.
        # `al_recibir_linea(linea)` puede devolver True para indicar que ya ha tratado la línea.
        self.log("$ " + " ".join(str(c) for c in comando))
        self.proceso = subprocess.Popen(
            [str(c) for c in comando], cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, errors="replace", bufsize=1)
        try:
            for linea in self.proceso.stdout:
                linea = linea.rstrip()
                if al_recibir_linea and al_recibir_linea(linea):
                    continue
                if linea:
                    self.log(linea)
            codigo = self.proceso.wait()
        finally:
            if self.proceso.poll() is None:
                self.proceso.kill()
        if self._cancelar.is_set():
            raise Cancelada()
        if codigo != 0:
            raise ErrorUsuario("El comando '%s' ha fallado (código %d)" % (str(comando[0]), codigo))


class GestorTareas:
    def __init__(self, emitir, maximo_log=500, maximo_metricas=2000):
        self._emitir_fuera = emitir
        self._hilo = None
        self._cancelar = threading.Event()
        self._tarea = None
        self.estado = {"nombre": None, "proyecto": None, "estado": "libre", "progreso": 0, "mensaje": ""}
        self.registro = collections.deque(maxlen=maximo_log)
        self.metricas = collections.deque(maxlen=maximo_metricas)

    @property
    def ocupado(self):
        return self._hilo is not None and self._hilo.is_alive()

    def instantanea(self):
        # Lo que necesita una página recién abierta para ponerse al día
        return {"tipo": "instantanea", "tarea": dict(self.estado),
                "log": list(self.registro), "metricas": list(self.metricas)}

    def _emitir(self, evento):
        if evento["tipo"] == "progreso":
            self.estado["progreso"] = evento["progreso"]
            if evento["mensaje"]:
                self.estado["mensaje"] = evento["mensaje"]
            evento = {"tipo": "tarea", "tarea": dict(self.estado)}
        elif evento["tipo"] == "log":
            self.registro.append(evento["linea"])
        elif evento["tipo"] == "metrica":
            self.metricas.append({k: v for k, v in evento.items() if k != "tipo"})
        self._emitir_fuera(evento)

    def _cambiar_estado(self, **cambios):
        self.estado.update(cambios)
        self._emitir_fuera({"tipo": "tarea", "tarea": dict(self.estado)})

    def lanzar(self, nombre, funcion, proyecto, parametros):
        if self.ocupado:
            raise ErrorUsuario("Ya hay una tarea en curso (%s). Espera o cancélala." % self.estado["nombre"])
        try:
            inspect.signature(funcion).bind(None, proyecto, **parametros)
        except TypeError:
            raise ErrorUsuario("Parámetros no válidos para la tarea '%s'" % nombre)

        self._cancelar.clear()
        self.registro.clear()
        self.metricas.clear()
        self._tarea = Tarea(nombre, self._emitir, self._cancelar)
        self._cambiar_estado(nombre=nombre, proyecto=proyecto.nombre, estado="en_curso", progreso=0, mensaje="Empezando...")
        self._hilo = threading.Thread(target=self._ejecutar, args=(funcion, proyecto, parametros), daemon=True)
        self._hilo.start()

    def _ejecutar(self, funcion, proyecto, parametros):
        try:
            funcion(self._tarea, proyecto, **parametros)
            self._cambiar_estado(estado="terminada", progreso=100, mensaje="Terminada")
        except Cancelada:
            self._cambiar_estado(estado="cancelada", mensaje="Cancelada por el usuario")
        except ErrorUsuario as error:
            self._tarea.log("ERROR: %s" % error)
            self._cambiar_estado(estado="error", mensaje=str(error))
        except Exception as error:      # fallo inesperado: lo dejamos todo en el log
            self._tarea.log(traceback.format_exc())
            self._cambiar_estado(estado="error", mensaje="Error inesperado: %s" % error)

    def cancelar(self):
        if not self.ocupado:
            raise ErrorUsuario("No hay ninguna tarea en curso")
        self._cancelar.set()
        proceso = self._tarea.proceso
        if proceso is not None and proceso.poll() is None:
            proceso.terminate()
