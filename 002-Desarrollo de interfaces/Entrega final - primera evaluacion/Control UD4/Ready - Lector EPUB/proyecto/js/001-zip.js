/** Lector de archivos ZIP sin librerías (un EPUB es un ZIP). */
const FIN_DIRECTORIO = 0x06054b50;
const ENTRADA_DIRECTORIO = 0x02014b50;
const LIMITE_ARCHIVO = 40 * 1024 * 1024; // protege de un ZIP que se expande sin fin

export class ErrorLibro extends Error {}

export function leerZip(buffer) {
  const vista = new DataView(buffer);
  // Mensajes concretos: no es lo mismo un archivo vacío que otro formato renombrado.
  if (buffer.byteLength === 0) throw new ErrorLibro("El archivo está vacío (0 bytes). Si está en la nube, descárgalo primero al equipo.");
  let fin = -1;
  // El final del directorio está en los últimos 64 KB.
  for (let i = buffer.byteLength - 22; i >= 0 && i > buffer.byteLength - 65558; i -= 1) {
    if (vista.getUint32(i, true) === FIN_DIRECTORIO) { fin = i; break; }
  }
  if (fin < 0) {
    // Si empieza como un ZIP ("PK") pero no tiene final, está cortado; si no, es otra cosa.
    if (buffer.byteLength < 22 || vista.getUint16(0, true) !== 0x4b50) {
      throw new ErrorLibro("El archivo no es un EPUB por dentro (puede ser un PDF, MOBI o AZW con el nombre cambiado, o una descarga fallida).");
    }
    throw new ErrorLibro(`El archivo está incompleto: falta el final (${Math.round(buffer.byteLength / 1024)} KB leídos). Prueba a descargarlo de nuevo.`);
  }

  const total = vista.getUint16(fin + 10, true);
  const inicioDeclarado = vista.getUint32(fin + 16, true);
  if (total === 0xffff || inicioDeclarado === 0xffffffff) throw new ErrorLibro("El libro usa el formato ZIP64, que este lector todavía no admite.");
  // Algunos libros llevan bytes de más al principio: se corrigen todas las posiciones.
  const sobrante = Math.max(0, fin - vista.getUint32(fin + 12, true) - inicioDeclarado);
  let posicion = inicioDeclarado + sobrante;
  const texto = new TextDecoder();
  const entradas = new Map();
  for (let i = 0; i < total; i += 1) {
    if (posicion + 46 > buffer.byteLength || vista.getUint32(posicion, true) !== ENTRADA_DIRECTORIO) {
      throw new ErrorLibro("El archivo está dañado: no se puede leer su contenido.");
    }
    const largoNombre = vista.getUint16(posicion + 28, true);
    const nombre = texto.decode(new Uint8Array(buffer, posicion + 46, largoNombre));
    entradas.set(nombre, {
      metodo: vista.getUint16(posicion + 10, true),
      comprimido: vista.getUint32(posicion + 20, true),
      tamano: vista.getUint32(posicion + 24, true),
      cabecera: vista.getUint32(posicion + 42, true) + sobrante
    });
    posicion += 46 + largoNombre + vista.getUint16(posicion + 30, true) + vista.getUint16(posicion + 32, true);
  }

  // Hay libros que citan un archivo con otras mayúsculas o con las tildes compuestas de otra forma.
  const normal = (n) => n.normalize("NFC").toLowerCase();
  const parecidos = new Map([...entradas].map(([n, e]) => [normal(n), e]));
  const buscar = (nombre) => entradas.get(nombre) || parecidos.get(normal(nombre));

  async function bytes(nombre) {
    const entrada = buscar(nombre);
    if (!entrada) throw new ErrorLibro(`Al libro le falta un archivo interno (${nombre}).`);
    if (entrada.tamano > LIMITE_ARCHIVO) throw new ErrorLibro("El libro contiene un archivo demasiado grande.");
    const inicio = entrada.cabecera + 30 + vista.getUint16(entrada.cabecera + 26, true) + vista.getUint16(entrada.cabecera + 28, true);
    const datos = new Uint8Array(buffer, inicio, entrada.comprimido);
    if (entrada.metodo === 0) return datos.slice();
    if (entrada.metodo !== 8) throw new ErrorLibro("El libro usa una compresión que este lector no admite.");
    const flujo = new Blob([datos]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(flujo).arrayBuffer());
  }

  return {
    existe: (nombre) => Boolean(buscar(nombre)),
    bytes,
    texto: async (nombre) => texto.decode(await bytes(nombre))
  };
}
