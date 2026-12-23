import { NextResponse } from "next/server"
import { query } from "@/lib/db"
import { SOLO_HOY_SQL } from "@/lib/today"
import { indexarEnElastic } from "@/lib/elastic"
import { ahoraColombia } from "@/lib/hora-colombia"
import { esTolvaAsignable } from "@/lib/tolvas"
import { COLUMNAS_DESPACHO, filaACamion } from "@/lib/visitante"
import { DESTINOS_SIN_TOLVA } from "@/lib/destinos"

// Siempre leer de la base, nunca servir una respuesta en caché
export const dynamic = "force-dynamic"

// GET /api/visitantes — registros de hoy (00:00 a 23:59, hora de Colombia)
export async function GET() {
  try {
    const result = await query(`
      SELECT ${COLUMNAS_DESPACHO}
      FROM visitantes
      WHERE ${SOLO_HOY_SQL}
        -- Trituradora y Tanques se muestran aunque portería no haya puesto el material
        AND (COALESCE(tipo_material, '') <> '' OR destino = ANY($1::text[]))
        AND hora_cancelacion IS NULL  -- turnos cancelados no se muestran (siguen en la base)
      ORDER BY creado_en ASC
    `, [DESTINOS_SIN_TOLVA])
    return NextResponse.json(result.rows.map(filaACamion))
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

    if (tolva != null && !esTolvaAsignable(tolva)) {
      return NextResponse.json({ error: "Tolva no válida" }, { status: 400 })
    }

    const result = await query(
      `INSERT INTO visitantes (placa, nombre_completo, municipio, tipo_material, cantidad_m3, tolva, tipo_visitante)
       VALUES ($1, $2, $3, $4, $5, $6, 'VOLQUETA')
       RETURNING ${COLUMNAS_DESPACHO},
                 to_char(creado_en, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS creado_en_utc`,
      [plateNumber, driverName, destination, material, cantidad_m3 ?? null, tolva ?? null]
    )

    const row = result.rows[0]

    // Crea el documento en Elastic con el mismo id de la base
    const num = (v: unknown) => (v != null ? Number(v) : null)
    await indexarEnElastic(row.id, {
      id: Number(row.id),
      placa: row.placa,
      nombre_completo: row.nombre_completo,
      municipio: row.municipio,
      tipo_visitante: "VOLQUETA",
      tipo_material: row.tipo_material,
      cantidad_m3: num(row.cantidad_m3),
      tolva: num(row.tolva),
      // creado_en se guarda en UTC sin zona; la base lo devuelve ya como ISO UTC
      creado_en: row.creado_en_utc ?? null,
      hora_entrada: ahoraColombia().iso,
      hora_entrada_despacho: null,
      hora_salida_despacho: null,
      hora_inicio_encarpado: null,
      hora_encarpado: null,
    })

    return NextResponse.json(filaACamion(row), { status: 201 })
  } catch (error) {
    console.error("POST /api/visitantes error:", error)
    return NextResponse.json({ error: "Error al registrar la volqueta" }, { status: 500 })
  }
}
