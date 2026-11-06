/**
 * Hora de Colombia (UTC-5, sin horario de verano), sin importar la zona del
 * servidor. Cloud Run corre en UTC.
 */
const partesColombia = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Bogota",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
})

export function ahoraColombia(fecha = new Date()) {
  const p = Object.fromEntries(partesColombia.formatToParts(fecha).map(x => [x.type, x.value]))
  return {
    /** "HH:MM", el formato que guarda la base de datos */
    hhmm: `${p.hour}:${p.minute}`,
    /**
     * ISO con zona, el formato de los campos fecha en Elastic. Segundos en 00
     * porque la base solo guarda HH:MM: así coincide con la sincronización
     * base → Elastic que ya existe y no hay valores que se pisen entre sí.
     */
    iso: `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00-05:00`,
  }
}
