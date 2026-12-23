/**
 * Lugares a los que portería envía la volqueta (columna `visitantes.destino`).
 * Los nombres deben ser iguales a los botones de "Destino" del formulario de
 * visitantes. No confundir con `municipio`, que es a dónde se lleva el material.
 */
export const DESTINOS = ["Tolvas", "Trituradora", "Tanques de recuperación"] as const

export type Destino = (typeof DESTINOS)[number]

/** Destinos que no cargan de una tolva: no se les pide ni se descuentan existencias. */
export const DESTINOS_SIN_TOLVA: Destino[] = ["Trituradora", "Tanques de recuperación"]

/** Convierte el valor de la base; vacío o desconocido = null (sin destino). */
export function aDestino(valor: unknown): Destino | null {
  return DESTINOS.find(d => d === valor) ?? null
}

/** Las volquetas sin destino siguen el proceso de siempre, con tolva. */
export function usaTolva(destino: Destino | null) {
  return destino === null || !DESTINOS_SIN_TOLVA.includes(destino)
}
