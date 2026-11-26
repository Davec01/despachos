import pool, { query } from "@/lib/db"
import { TOLVAS } from "@/lib/tolvas"

/**
 * Existencias de material por tolva (tabla `estado_tolvas`).
 *
 * La tabla es un historial: cada cambio agrega una fila nueva y la vigente es
 * la de mayor `id`. No se ordena por `actualizado_en` porque hay filas con
 * horas en zonas distintas (UTC y Colombia) y eso elegía una fila vieja.
 */

// Todas las columnas de la tabla (tolva_1 … tolva_19). Al agregar una fila se
// copian todas, aunque alguna tolva ya no esté en el catálogo (ej. la 15).
const COLUMNAS_TOLVA = Array.from({ length: 19 }, (_, i) => `tolva_${i + 1}`)

// Clave fija del candado para que dos descuentos simultáneos no lean la misma fila
const CANDADO_EXISTENCIAS = 82470301

/** Última fila de existencias (la de mayor id). */
export async function leerExistencias() {
  const result = await query(`SELECT * FROM estado_tolvas ORDER BY id DESC LIMIT 1`)
  const row = result.rows[0]
  if (!row) return { existencias: {} as Record<number, number>, actualizadoEn: null, id: null }

  const existencias: Record<number, number> = {}
  for (const [key, value] of Object.entries(row)) {
    const m = key.match(/^tolva_(\d+)$/)
    if (m && value != null) existencias[Number(m[1])] = Number(value)
  }
  return { existencias, actualizadoEn: row.actualizado_en ?? null, id: row.id as number }
}

/**
 * Descuenta `cantidad` m³ de una tolva agregando una fila nueva: copia la
 * última fila con esa tolva reducida. `actualizado_en` toma su valor por
 * defecto (hora de Colombia). Devuelve el id de la fila nueva.
 */
export async function descontarExistencia(tolva: number, cantidad: number) {
  const col = `tolva_${tolva}`
  if (!TOLVAS.some(t => t.id === tolva)) throw new Error(`Tolva no válida: ${tolva}`)

  const seleccion = COLUMNAS_TOLVA.map(c => (c === col ? `${c} - $1` : c)).join(", ")
  const client = await pool.connect()
  try {
    await client.query("BEGIN")
    await client.query("SELECT pg_advisory_xact_lock($1)", [CANDADO_EXISTENCIAS])
    const res = await client.query(
      `INSERT INTO estado_tolvas (${COLUMNAS_TOLVA.join(", ")}, observaciones)
       SELECT ${seleccion}, observaciones
       FROM estado_tolvas
       ORDER BY id DESC
       LIMIT 1
       RETURNING id`,
      [cantidad]
    )
    await client.query("COMMIT")
    return (res.rows[0]?.id as number | undefined) ?? null
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {})
    throw err
  } finally {
    client.release()
  }
}
