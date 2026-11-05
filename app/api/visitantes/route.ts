import { NextResponse } from "next/server"
import { query } from "@/lib/db"
import { SOLO_HOY_SQL } from "@/lib/today"

// Siempre leer de la base, nunca servir una respuesta en caché
export const dynamic = "force-dynamic"

function rowToTruck(row: Record<string, unknown>) {
  // Extrae solo HH:MM de cualquier formato de hora_entrada o creado_en
  const rawEntrada = row.hora_entrada as string | null
  let horaLlegada = "--:--"
  if (rawEntrada) {
    const m = rawEntrada.match(/(\d{1,2}):(\d{2})/)
    horaLlegada = m ? `${m[1].padStart(2,"0")}:${m[2]}` : rawEntrada
  } else if (row.creado_en) {
    horaLlegada = new Date(row.creado_en as string).toLocaleTimeString("es-CO", {
      hour: "2-digit", minute: "2-digit", hour12: false,
    })
  }

  let status: "waiting" | "loading" | "dispatched" | "encarpando" | "encarpado" = "waiting"
  if (row.hora_encarpado) status = "encarpado"
  else if (row.hora_inicio_encarpado) status = "encarpando"
  else if (row.hora_salida_despacho) status = "dispatched"
  else if (row.hora_entrada_despacho) status = "loading"

  const num = (v: unknown) => (v != null ? Number(v) : null)

  return {
    id: String(row.id),
    plateNumber: (row.placa as string) ?? "",
    driverName: (row.nombre_completo as string) ?? "",
    arrivalTime: horaLlegada,
    destination: (row.municipio as string) ?? "",
    material: (row.tipo_material as string) ?? "",
    cantidad_m3: num(row.cantidad_m3),
    tolva: num(row.tolva),
    alto: num(row.alto),
    ancho: num(row.ancho),
    largo: num(row.largo),
    muerto: num(row.muerto),
    capacidad: num(row.capacidad),
    status,
  }
}

// GET /api/visitantes — registros de hoy (00:00 a 23:59, hora de Colombia)
export async function GET() {
  try {
    const result = await query(`
      SELECT id, placa, nombre_completo, municipio, tipo_material, cantidad_m3, tolva,
             alto, ancho, largo, muerto, capacidad, hora_entrada, creado_en,
             hora_entrada_despacho, hora_salida_despacho, hora_inicio_encarpado, hora_encarpado
      FROM visitantes
      WHERE ${SOLO_HOY_SQL}
        AND tipo_material IS NOT NULL
        AND tipo_material <> ''
      ORDER BY creado_en ASC
    `)
    return NextResponse.json(result.rows.map(rowToTruck))
  } catch (error) {
    console.error("GET /api/visitantes error:", error)
    return NextResponse.json({ error: "Error al consultar la base de datos" }, { status: 500 })
  }
}

// POST /api/visitantes — registrar nueva volqueta
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { plateNumber, driverName, destination, material, cantidad_m3, tolva } = body

    const result = await query(
      `INSERT INTO visitantes (placa, nombre_completo, municipio, tipo_material, cantidad_m3, tolva, tipo_visitante)
       VALUES ($1, $2, $3, $4, $5, $6, 'VOLQUETA')
       RETURNING id, placa, nombre_completo, municipio, tipo_material, cantidad_m3, tolva,
                 alto, ancho, largo, muerto, capacidad, hora_entrada, creado_en,
                 hora_entrada_despacho, hora_salida_despacho, hora_inicio_encarpado, hora_encarpado`,
      [plateNumber, driverName, destination, material, cantidad_m3 ?? null, tolva ?? null]
    )

    return NextResponse.json(rowToTruck(result.rows[0]), { status: 201 })
  } catch (error) {
    console.error("POST /api/visitantes error:", error)
    return NextResponse.json({ error: "Error al registrar la volqueta" }, { status: 500 })
  }
}
