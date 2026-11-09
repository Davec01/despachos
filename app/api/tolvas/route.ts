import { NextResponse } from "next/server"
import { leerExistencias } from "@/lib/existencias"

export const dynamic = "force-dynamic"

// GET /api/tolvas — existencia actual de material por tolva (última fila de estado_tolvas)
export async function GET() {
  try {
    const { existencias, actualizadoEn } = await leerExistencias()
    return NextResponse.json({ existencias, actualizadoEn })
  } catch (error) {
    console.error("GET /api/tolvas error:", error)
    return NextResponse.json({ error: "Error al consultar existencias de tolvas" }, { status: 500 })
  }
}
