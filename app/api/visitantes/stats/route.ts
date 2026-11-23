import { NextResponse } from "next/server"
import { query } from "@/lib/db"
import { SOLO_HOY_SQL } from "@/lib/today"

export const dynamic = "force-dynamic"

function parseHora(str: string): number | null {
  if (!str) return null

  const hm = str.match(/^(\d{1,2}):(\d{2})/)
  if (hm) return parseInt(hm[1]) * 60 + parseInt(hm[2])

  const ampm = str.match(/(\d{1,2}):(\d{2})\s*(a\.?\s*m\.?|p\.?\s*m\.?|am|pm)/i)
  if (ampm) {
    let h = parseInt(ampm[1])
    const m = parseInt(ampm[2])
    const period = ampm[3].replace(/[\s.]/g, "").toLowerCase()
    if (period === "pm" && h < 12) h += 12
    if (period === "am" && h === 12) h = 0
    return h * 60 + m
  }

  return null
}

// GET /api/visitantes/stats — promedio de hoy basado en hora_entrada_despacho y hora_salida_despacho
export async function GET() {
  try {
    // Con 2 materiales (en el orden que se hayan cargado), la carga va desde el
    // primer inicio hasta el último fin; solo cuentan las que terminaron todo.
    const result = await query(`
      SELECT hora_entrada_despacho, hora_salida_despacho,
             hora_entrada_despacho2, hora_salida_despacho2
      FROM visitantes
      WHERE hora_entrada_despacho IS NOT NULL
        AND hora_salida_despacho IS NOT NULL
        AND (COALESCE(tipo_material2, '') = '' OR hora_salida_despacho2 IS NOT NULL)
        AND ${SOLO_HOY_SQL}
        AND hora_cancelacion IS NULL
      ORDER BY creado_en DESC
      LIMIT 5
    `)

    const diffs: number[] = []

    for (const row of result.rows) {
      const inicios = [row.hora_entrada_despacho, row.hora_entrada_despacho2].map(parseHora).filter((m): m is number => m != null)
      const fines = [row.hora_salida_despacho, row.hora_salida_despacho2].map(parseHora).filter((m): m is number => m != null)
      const entrada = inicios.length ? Math.min(...inicios) : null
      const salida = fines.length ? Math.max(...fines) : null
      if (entrada == null || salida == null) continue
      let diff = salida - entrada
      if (diff < 0) diff += 24 * 60
      if (diff > 0) diffs.push(diff)
    }

    let avgWaitTime = "-- min"
    if (diffs.length > 0) {
      const avg = Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length)
      if (avg >= 60) {
        const h = Math.floor(avg / 60)
        const m = avg % 60
        avgWaitTime = m > 0 ? `${h}h ${m}min` : `${h}h`
      } else {
        avgWaitTime = `${avg} min`
      }
    }

    return NextResponse.json({ avgWaitTime })
  } catch (error) {
    console.error("GET /api/visitantes/stats error:", error)
    return NextResponse.json({ avgWaitTime: "-- min" })
  }
}
