import { NextResponse } from "next/server"
import { query } from "@/lib/db"
import { TOLVAS } from "@/lib/tolvas"

function esTolvaValida(t: unknown): t is number {
  return typeof t === "number" && TOLVAS.some(x => x.id === t)
}

function horaActual() {
  const now = new Date()
  return `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`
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

      await query(
        `UPDATE visitantes SET hora_entrada_despacho = $1 WHERE id = $2`,
        [horaActual(), id]
      )
      return NextResponse.json({ id, status: "loading" })
    }

    if (action === "dispatch") {
      await query(
        `UPDATE visitantes SET hora_salida_despacho = $1 WHERE id = $2`,
        [horaActual(), id]
      )
      return NextResponse.json({ id, status: "dispatched" })
    }

    if (action === "start_encarpado") {
      await query(
        `UPDATE visitantes SET hora_inicio_encarpado = $1 WHERE id = $2`,
        [horaActual(), id]
      )
      return NextResponse.json({ id, status: "encarpando" })
    }

    if (action === "encarpado") {
      await query(
        `UPDATE visitantes SET hora_encarpado = $1 WHERE id = $2`,
        [horaActual(), id]
      )
      return NextResponse.json({ id, status: "encarpado" })
    }

    return NextResponse.json({ error: "Acción no válida" }, { status: 400 })
  } catch (error) {
    console.error("PATCH /api/visitantes/[id] error:", error)
    return NextResponse.json({ error: "Error al actualizar" }, { status: 500 })
  }
}
