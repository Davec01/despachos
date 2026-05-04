import { NextResponse } from "next/server"
import { query } from "@/lib/db"

export async function GET() {
  const env = {
    PGHOST: process.env.PGHOST ?? "NO DEFINIDA",
    PGPORT: process.env.PGPORT ?? "NO DEFINIDA",
    PGDATABASE: process.env.PGDATABASE ?? "NO DEFINIDA",
    PGUSER: process.env.PGUSER ?? "NO DEFINIDA",
    PGPASSWORD: process.env.PGPASSWORD ? "***OK***" : "NO DEFINIDA",
  }

  try {
    await query("SELECT 1")
    return NextResponse.json({ status: "ok", db: "conectada", env })
  } catch (err: unknown) {
    const error = err as Error & { code?: string }
    return NextResponse.json(
      { status: "error", db: "fallo", mensaje: error.message, codigo: error.code, env },
      { status: 500 }
    )
  }
}
