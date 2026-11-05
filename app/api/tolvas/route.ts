import { NextResponse } from "next/server"
import { query } from "@/lib/db"

export const dynamic = "force-dynamic"

// GET /api/tolvas — existencia actual de material por tolva
export async function GET() {
  try {
    const result = await query(`SELECT * FROM estado_tolvas ORDER BY actualizado_en DESC NULLS LAST LIMIT 1`)
    const row = result.rows[0]
    if (!row) return NextResponse.json({ existencias: {}, actualizadoEn: null })

    const existencias: Record<number, number> = {}
    for (const [key, value] of Object.entries(row)) {
      const m = key.match(/^tolva_(\d+)$/)
      if (m && value != null) existencias[Number(m[1])] = Number(value)
    }

    return NextResponse.json({ existencias, actualizadoEn: row.actualizado_en ?? null })
  } catch (error) {
    console.error("GET /api/tolvas error:", error)
    return NextResponse.json({ error: "Error al consultar existencias de tolvas" }, { status: 500 })
  }
}
