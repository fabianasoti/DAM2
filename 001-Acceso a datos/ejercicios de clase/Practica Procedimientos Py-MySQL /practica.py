import mysql.connector

conexion = mysql.connector.connect(
	host="localhost",
	user="app_biblioteca",
	password="Biblio_2026",
	database="biblioteca"
)
cursor = conexion.cursor()

# Paso 4: Listar todos los libros
print("=== Listado de libros ===")
cursor.callproc("listar_libros", ())
for resultado in cursor.stored_results():
	for id_libro, titulo, autor, ejemplares in resultado.fetchall():
		print(f"{id_libro} - {titulo} ({autor}) - {ejemplares} ejemplares")

# Paso 5: Buscar por autor (parámetro IN)
print()
print("=== Libros de Federico García Lorca ===")
cursor.callproc("buscar_por_autor", ("Federico García Lorca",))
for resultado in cursor.stored_results():
	for titulo, ejemplares in resultado.fetchall():
		print(f"{titulo} - {ejemplares} ejemplares")

# Paso 6: Contar libros (parámetro OUT)
print()
print("=== Total de libros ===")
resultado = cursor.callproc("contar_libros", (0,))
print(f"Hay {resultado[0]} libros en la biblioteca")

# Paso 8 (Parte 1): Prestar libro 1 (correcto)
print()
print("=== Préstamo del libro 1 ===")
try:
	cursor.callproc("prestar_libro", (1,))
	conexion.commit()
	print("Préstamo registrado")
except mysql.connector.Error as e:
	conexion.rollback()
	print(f"Error: {e.msg}")

# Paso 8 (Parte 2): Prestar libro 4 (provoca error controlado)
print()
print("=== Préstamo del libro 4 ===")
try:
	cursor.callproc("prestar_libro", (4,))
	conexion.commit()
	print("Préstamo registrado")
except mysql.connector.Error as e:
	conexion.rollback()
	print(f"Error: {e.msg}")

# Paso 9: Comprobar permisos mínimos
print()
print("=== Prueba de permisos ===")
try:
	cursor.execute("SELECT * FROM libros")
except mysql.connector.Error as e:
	print(f"Acceso denegado: {e.msg}")

# Cierre
cursor.close()
conexion.close()
