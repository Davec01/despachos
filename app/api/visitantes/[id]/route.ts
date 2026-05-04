import { NextResponse } from "next/server"
import { query } from "@/lib/db"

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
      await query(`UPDATE visitantes SET tolva = $1 WHERE id = $2`, [tolva, id])
      return NextResponse.json({ id, tolva })
    }

    if (action === "start_loading") {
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

    return NextResponse.json({ error: "Acción no válida" }, { status: 400 })
  } catch (error) {
    console.error("PATCH /api/visitantes/[id] error:", error)
    return NextResponse.json({ error: "Error al actualizar" }, { status: 500 })
  }
}
