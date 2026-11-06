import { NextResponse } from "next/server"
import { query } from "@/lib/db"
import { TOLVAS } from "@/lib/tolvas"
import { actualizarEnElastic } from "@/lib/elastic"
import { ahoraColombia } from "@/lib/hora-colombia"

function esTolvaValida(t: unknown): t is number {
  return typeof t === "number" && TOLVAS.some(x => x.id === t)
}

// Acciones que solo marcan la hora de una etapa del proceso
const ETAPAS = {
  dispatch:        { campo: "hora_salida_despacho",  status: "dispatched" },
  start_encarpado: { campo: "hora_inicio_encarpado", status: "encarpando" },
  encarpado:       { campo: "hora_encarpado",        status: "encarpado" },
} as const

/**
 * Guarda la hora de la etapa en la base ("HH:MM", hora de Colombia) y la
 * refleja en Elastic (fecha completa con zona, porque allí el campo es date).
 */
async function marcarEtapa(id: string, campo: string) {
  const ahora = ahoraColombia()
  await query(`UPDATE visitantes SET ${campo} = $1 WHERE id = $2`, [ahora.hhmm, id])
  await actualizarEnElastic(id, { [campo]: ahora.iso })
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { action, tolva } = body

    if (action === "set_tolva") {
      if (!esTolvaValida(tolva)) {
        return NextResponse.json({ error: "Tolva no válida" }, { status: 400 })
      }
      await query(`UPDATE visitantes SET tolva = $1 WHERE id = $2`, [tolva, id])
      await actualizarEnElastic(id, { tolva })
      return NextResponse.json({ id, tolva })
    }

    if (action === "start_loading") {
      const truckRes = await query(
        `SELECT tolva, cantidad_m3 FROM visitantes WHERE id = $1`,
        [id]
      )
      const truck = truckRes.rows[0]
      if (!truck) {
        return NextResponse.json({ error: "Volqueta no encontrada" }, { status: 404 })
      }
      const truckTolva = truck.tolva != null ? Number(truck.tolva) : null
      const cantidad = truck.cantidad_m3 != null ? Number(truck.cantidad_m3) : 0

      // Obligatorio: no se puede cargar sin una tolva asignada
      if (!esTolvaValida(truckTolva)) {
        return NextResponse.json(
          { error: "Debe seleccionar una tolva antes de iniciar la carga" },
          { status: 400 }
        )
      }

      if (cantidad > 0) {
        const col = `tolva_${truckTolva}`
        const latestEstado = await query(
          `SELECT id FROM estado_tolvas ORDER BY actualizado_en DESC NULLS LAST LIMIT 1`
        )
        const estadoId = latestEstado.rows[0]?.id
        if (estadoId != null) {
          await query(
            `UPDATE estado_tolvas SET ${col} = ${col} - $1, actualizado_en = NOW() WHERE id = $2`,
            [cantidad, estadoId]
          )
        }
      }

      await marcarEtapa(id, "hora_entrada_despacho")
      return NextResponse.json({ id, status: "loading" })
    }

    if (typeof action === "string" && Object.hasOwn(ETAPAS, action)) {
      const etapa = ETAPAS[action as keyof typeof ETAPAS]
      await marcarEtapa(id, etapa.campo)
      return NextResponse.json({ id, status: etapa.status })
    }

    return NextResponse.json({ error: "Acción no válida" }, { status: 400 })
  } catch (error) {
    console.error("PATCH /api/visitantes/[id] error:", error)
    return NextResponse.json({ error: "Error al actualizar" }, { status: 500 })
  }
}
