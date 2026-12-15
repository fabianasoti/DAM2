/** Fechas como texto "AAAA-MM-DD" en hora local (no en UTC). */
export function claveDia(fecha = new Date()) {
  const dos = (n) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

export function desdeClave(clave) {
  const [anio, mes, dia] = clave.split("-").map(Number);
  return new Date(anio, mes - 1, dia, 12);
}

export function sumarDias(clave, cantidad) {
  const fecha = desdeClave(clave);
  fecha.setDate(fecha.getDate() + cantidad);
  return claveDia(fecha);
}

/** Días seguidos hasta hoy. Si hoy aún no cuenta, se mira desde ayer. */
export function rachaActual(dias, hoy = claveDia()) {
  const marcados = new Set(dias);
  let dia = marcados.has(hoy) ? hoy : sumarDias(hoy, -1);
  let total = 0;
  while (marcados.has(dia)) {
    total += 1;
    dia = sumarDias(dia, -1);
  }
  return total;
}

export function mejorRacha(dias) {
  const ordenados = [...new Set(dias)].sort();
  let mejor = 0;
  let actual = 0;
  let anterior = null;
  for (const dia of ordenados) {
    actual = anterior && sumarDias(anterior, 1) === dia ? actual + 1 : 1;
    mejor = Math.max(mejor, actual);
    anterior = dia;
  }
  return mejor;
}
