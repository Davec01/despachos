/**
 * Fila de `visitantes` → volqueta del despacho, y cálculo del estado del proceso.
 *
 * El estado no se guarda en un campo: se deduce de qué horas están llenas.
 * Una volqueta puede traer 2 materiales (`tipo_material2`); en ese caso debe
 * completar las 2 cargas antes de pasar al encarpado.
 */

import { aDestino } from "@/lib/destinos"

export type TruckStatus = "waiting" | "loading" | "dispatched" | "encarpando" | "encarpado"

/** Columnas que necesita el despacho (sin fotos, que son pesadas). */
export const COLUMNAS_DESPACHO = `
  id, placa, nombre_completo, municipio, destino, tipo_material, cantidad_m3, tolva,
  tipo_material2, cantidad_m3_2, tolva2,
  alto, ancho, largo, muerto, capacidad, hora_entrada, creado_en,
  hora_entrada_despacho, hora_salida_despacho,
  hora_entrada_despacho2, hora_salida_despacho2,
  hora_inicio_encarpado, hora_encarpado, hora_cancelacion`

type Fila = Record<string, unknown>

const lleno = (v: unknown) => v != null && String(v).trim() !== ""

export function tieneMaterial2(row: Fila) {
  return lleno(row.tipo_material2)
}

export type EstadoCarga = "pendiente" | "cargando" | "cargada"

/**
 * Columnas de horas de cada material. Las horas son POR MATERIAL (no por
 * orden): el material 2 puede cargarse primero si el operador lo elige.
 */
export const HORAS_MATERIAL = {
  1: { entrada: "hora_entrada_despacho", salida: "hora_salida_despacho" },
  2: { entrada: "hora_entrada_despacho2", salida: "hora_salida_despacho2" },
} as const

export interface EstadoProceso {
  status: TruckStatus
  /** 1 o 2: cuántas cargas debe hacer la volqueta */
  totalCargas: 1 | 2
  /** Estado de la carga de cada material: [material 1, material 2 (o null)] */
  cargas: [EstadoCarga, EstadoCarga | null]
  /** Material que se está cargando ahora, o null */
  materialEnCurso: 1 | 2 | null
  /** Con una carga terminada y otra pendiente: el material que falta */
  materialSiguiente: 1 | 2 | null
  /** Material que se cargó (o se está cargando) primero; 1 si aún no empieza */
  primerMaterial: 1 | 2
  /** Número de la carga actual o siguiente en orden (para "Carga 1 de 2") */
  cargaActual: 1 | 2
  /** true si hay una carga en curso */
  cargando: boolean
}

function estadoCarga(entrada: unknown, salida: unknown): EstadoCarga {
  if (lleno(salida)) return "cargada"
  if (lleno(entrada)) return "cargando"
  return "pendiente"
}

export function estadoProceso(row: Fila): EstadoProceso {
  const totalCargas = tieneMaterial2(row) ? 2 : 1
  const c1 = estadoCarga(row.hora_entrada_despacho, row.hora_salida_despacho)
  const c2 = totalCargas === 2 ? estadoCarga(row.hora_entrada_despacho2, row.hora_salida_despacho2) : null

  // Orden: el material que empezó primero (si ambos empezaron, por la hora HH:MM)
  let primerMaterial: 1 | 2 = 1
  if (c2 && c2 !== "pendiente") {
    if (c1 === "pendiente") primerMaterial = 2
    else if (String(row.hora_entrada_despacho2) < String(row.hora_entrada_despacho)) primerMaterial = 2
  }

  const materialEnCurso: 1 | 2 | null = c1 === "cargando" ? 1 : c2 === "cargando" ? 2 : null
  const iniciadas = [c1, c2].filter(c => c && c !== "pendiente").length
  const terminadas = [c1, c2].filter(c => c === "cargada").length
  const materialSiguiente: 1 | 2 | null =
    totalCargas === 2 && terminadas === 1 && !materialEnCurso ? (c1 === "pendiente" ? 1 : 2) : null

  const base: Omit<EstadoProceso, "status"> = {
    totalCargas,
    cargas: [c1, c2],
    materialEnCurso,
    materialSiguiente,
    primerMaterial,
    cargaActual: (materialSiguiente ? 2 : Math.max(1, iniciadas)) as 1 | 2,
    cargando: materialEnCurso !== null,
  }

  if (lleno(row.hora_encarpado)) return { ...base, status: "encarpado" }
  if (lleno(row.hora_inicio_encarpado)) return { ...base, status: "encarpando" }
  if (terminadas === totalCargas) return { ...base, status: "dispatched" }
  // Cargando, o una carga lista y la otra pendiente: sigue en Carga
  if (iniciadas > 0) return { ...base, status: "loading" }
  return { ...base, status: "waiting" }
}

const num = (v: unknown) => (v != null ? Number(v) : null)

/** Convierte una fila de la base al formato que usa la pantalla. */
export function filaACamion(row: Fila) {
  // Extrae solo HH:MM de hora_entrada; si falta, usa creado_en (UTC) en hora de Colombia
  const rawEntrada = row.hora_entrada as string | null
  let horaLlegada = "--:--"
  if (rawEntrada) {
    const m = rawEntrada.match(/(\d{1,2}):(\d{2})/)
    horaLlegada = m ? `${m[1].padStart(2, "0")}:${m[2]}` : rawEntrada
  } else if (row.creado_en) {
    horaLlegada = new Date(row.creado_en as string).toLocaleTimeString("es-CO", {
      hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Bogota",
    })
  }

  return {
    id: String(row.id),
    plateNumber: (row.placa as string) ?? "",
    driverName: (row.nombre_completo as string) ?? "",
    arrivalTime: horaLlegada,
    destination: (row.municipio as string) ?? "",
    /** Lugar de la planta al que la envió portería (null = sin definir) */
    destino: aDestino(row.destino),
    material: (row.tipo_material as string) ?? "",
    cantidad_m3: num(row.cantidad_m3),
    tolva: num(row.tolva),
    material2: tieneMaterial2(row) ? String(row.tipo_material2) : null,
    cantidad_m3_2: num(row.cantidad_m3_2),
    tolva2: num(row.tolva2),
    alto: num(row.alto),
    ancho: num(row.ancho),
    largo: num(row.largo),
    muerto: num(row.muerto),
    capacidad: num(row.capacidad),
    ...estadoProceso(row),
  }
}

export type Camion = ReturnType<typeof filaACamion>
