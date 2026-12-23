export type TipoTolva = "tolva" | "tanque"

export interface Tolva {
  /** id interno: visitantes.tolva/tolva2 y estado_tolvas.tolva_<id> (NO cambia). */
  id: number
  /** N° del plano 02/12/26: lo que ve el operario. */
  plano: number
  tipo: TipoTolva
  /** m³; null = sin nivel (hoy todas tienen: el tanque 19 tiene 240). */
  volumen: number | null
  material: string
  empresa: "HV" | "EC"
}

/**
 * Catálogo del plano 02/12/26, ordenado por número de plano. Los ids 11 y 15
 * están retirados (ver IDS_RETIRADOS); sus columnas siguen en estado_tolvas.
 * El tanque (plano 19, id 21, 240 m³, solo Gruesa) es asignable desde la feature 150.
 */
export const TOLVAS: Tolva[] = [
  { plano: 1,  id: 1,  tipo: "tolva",  volumen: 80.3,  material: "Revoque", empresa: "HV" },
  { plano: 2,  id: 2,  tipo: "tolva",  volumen: 163.8, material: "Revoque", empresa: "HV" },
  { plano: 3,  id: 3,  tipo: "tolva",  volumen: 129.4, material: "Pega",    empresa: "EC" },
  { plano: 4,  id: 4,  tipo: "tolva",  volumen: 109.4, material: "Pega",    empresa: "EC" },
  { plano: 5,  id: 10, tipo: "tolva",  volumen: 176,   material: "Recebo",  empresa: "EC" },
  { plano: 6,  id: 9,  tipo: "tolva",  volumen: 61,    material: "Pega",    empresa: "EC" },
  { plano: 7,  id: 8,  tipo: "tolva",  volumen: 97.5,  material: "Revoque", empresa: "EC" },
  { plano: 8,  id: 7,  tipo: "tolva",  volumen: 75,    material: "Revoque", empresa: "EC" },
  { plano: 9,  id: 6,  tipo: "tolva",  volumen: 96.7,  material: "Revoque", empresa: "EC" },
  { plano: 10, id: 5,  tipo: "tolva",  volumen: 86.4,  material: "Revoque", empresa: "EC" },
  { plano: 11, id: 16, tipo: "tolva",  volumen: 37.4,  material: "Gruesa",  empresa: "HV" },
  { plano: 12, id: 17, tipo: "tolva",  volumen: 45,    material: "Gruesa",  empresa: "HV" },
  { plano: 13, id: 14, tipo: "tolva",  volumen: 121.3, material: "Revoque", empresa: "HV" },
  { plano: 14, id: 13, tipo: "tolva",  volumen: 102.3, material: "Pega",    empresa: "HV" },
  { plano: 15, id: 12, tipo: "tolva",  volumen: 109.4, material: "Revoque", empresa: "HV" },
  { plano: 16, id: 20, tipo: "tolva",  volumen: 75,    material: "Revoque", empresa: "HV" },
  { plano: 17, id: 18, tipo: "tolva",  volumen: 88.8,  material: "Pega",    empresa: "HV" },
  { plano: 18, id: 19, tipo: "tolva",  volumen: 86.9,  material: "Revoque", empresa: "HV" },
  { plano: 19, id: 21, tipo: "tanque", volumen: 240,   material: "Gruesa",  empresa: "HV" },
]

export const IDS_RETIRADOS = [11, 15] as const

export const byId: Record<number, Tolva> = Object.fromEntries(TOLVAS.map(t => [t.id, t]))
export const byPlano: Record<number, Tolva> = Object.fromEntries(TOLVAS.map(t => [t.plano, t]))

export const tieneNivel = (t: Tolva): t is Tolva & { volumen: number } => t.volumen != null

/** Tolvas con nivel (19, con el tanque), en orden de plano. */
export const TOLVAS_CON_NIVEL = TOLVAS.filter(tieneNivel)

/** Tolvas que ofrece el formulario de registro (sin material aún): sin el tanque 19 (R30). */
export const TOLVAS_PARA_REGISTRO = TOLVAS_CON_NIVEL.filter(t => t.tipo !== "tanque")

/** Un id se puede asignar a un despacho si es una tolva con nivel (no 11 ni 15; el tanque 21 sí). */
export function esTolvaAsignable(id: unknown): id is number {
  return typeof id === "number" && TOLVAS_CON_NIVEL.some(t => t.id === id)
}

/** Texto para pintar la tolva guardada por su id interno. */
export function etiquetaTolva(id: number | null): { texto: string; titulo: string } | null {
  if (id == null) return null
  const t = byId[id]
  if (t) {
    if (t.tipo === "tanque") return { texto: `Tanque ${t.plano}`, titulo: `Tanque ${t.plano} (id interno ${t.id})` }
    return { texto: `T${t.plano}`, titulo: `Tolva ${t.plano} (id interno ${t.id})` }
  }
  if ((IDS_RETIRADOS as readonly number[]).includes(id)) {
    return { texto: "Retirada", titulo: `Tolva retirada (id interno ${id})` }
  }
  return { texto: "Desconocida", titulo: `Tolva desconocida (id interno ${id})` }
}

/**
 * Tolvas cuyo material está contenido en el de la carga. Si ninguna coincide
 * (o no hay material), todas las tolvas con nivel salvo el tanque (solo para
 * cargas de Gruesa, feature 150 R29).
 */
export function tolvasParaMaterial(material: string): Tolva[] {
  const m = (material ?? "").toLowerCase()
  const coinciden = m ? TOLVAS_CON_NIVEL.filter(t => t.material && m.includes(t.material.toLowerCase())) : []
  return coinciden.length > 0 ? coinciden : TOLVAS_CON_NIVEL.filter(t => t.tipo !== "tanque")
}

/** Columnas de estado_tolvas: tolva_1 … tolva_21 (tolva_21 = tanque 19). */
export const COLUMNAS_ESTADO_TOLVAS = Array.from({ length: 21 }, (_, i) => `tolva_${i + 1}`)

/**
 * INSERT … SELECT que copia la última fila de estado_tolvas con
 * `tolva_<id> - $1`. Lanza si el id no es asignable.
 */
export function sqlDescuento(id: number): string {
  if (!esTolvaAsignable(id)) throw new Error(`Tolva no válida: ${id}`)
  const col = `tolva_${id}`
  const seleccion = COLUMNAS_ESTADO_TOLVAS.map(c => (c === col ? `${c} - $1` : c)).join(", ")
  return `INSERT INTO estado_tolvas (${COLUMNAS_ESTADO_TOLVAS.join(", ")}, observaciones)
       SELECT ${seleccion}, observaciones
       FROM estado_tolvas
       ORDER BY id DESC
       LIMIT 1
       RETURNING id`
}

export const EMPRESA_COLORS: Record<"HV" | "EC", string> = {
  HV: "bg-blue-500/15 text-blue-700 ring-blue-400/40",
  EC: "bg-green-500/15 text-green-700 ring-green-400/40",
}
