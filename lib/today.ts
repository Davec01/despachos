/**
 * Filtro SQL "solo hoy" en hora de Colombia (00:00 a 23:59:59).
 *
 * `visitantes.creado_en` es `timestamp without time zone` guardado en UTC,
 * así que el inicio del día en Bogotá se convierte a UTC antes de comparar.
 * Al pasar la medianoche el rango cambia solo y la lista arranca vacía.
 */
const INICIO_DIA_UTC =
  "((date_trunc('day', now() AT TIME ZONE 'America/Bogota') AT TIME ZONE 'America/Bogota') AT TIME ZONE 'UTC')"

export const SOLO_HOY_SQL = `creado_en >= ${INICIO_DIA_UTC} AND creado_en < ${INICIO_DIA_UTC} + INTERVAL '1 day'`
