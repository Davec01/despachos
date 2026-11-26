export interface Tolva {
  id: number
  volumen: number
  material: string
  empresa: "HV" | "EC"
}

/**
 * Tolvas en uso. La tabla estado_tolvas tiene columnas tolva_1 … tolva_19;
 * una tolva que ya no existe se quita de aquí (deja de mostrarse y de poder
 * asignarse), pero su columna se conserva en la tabla.
 * La tolva 15 se retiró el 26 nov 2026 (la 12 se había retirado el 23 nov
 * y se volvió a habilitar el 26 nov).
 */
export const TOLVAS: Tolva[] = [
  { id: 1,  volumen: 80.3,  material: "Revoque", empresa: "HV" },
  { id: 2,  volumen: 163.8, material: "Revoque", empresa: "HV" },
  { id: 3,  volumen: 129.4, material: "Pega",    empresa: "EC" },
  { id: 4,  volumen: 109.4, material: "Pega",    empresa: "EC" },
  { id: 5,  volumen: 86.4,  material: "Revoque", empresa: "EC" },
  { id: 6,  volumen: 96.7,  material: "Revoque", empresa: "EC" },
  { id: 7,  volumen: 75,    material: "Revoque", empresa: "EC" },
  { id: 8,  volumen: 97.5,  material: "Revoque", empresa: "EC" },
  { id: 9,  volumen: 61,    material: "Pega",    empresa: "EC" },
  { id: 10, volumen: 176,   material: "Recebo",  empresa: "EC" },
  { id: 11, volumen: 49.8,  material: "Gruesa",  empresa: "EC" },
  { id: 12, volumen: 109.4, material: "Revoque", empresa: "HV" },
  { id: 13, volumen: 102.3, material: "Pega",    empresa: "HV" },
  { id: 14, volumen: 121.3, material: "Revoque", empresa: "HV" },
  { id: 16, volumen: 37.4,  material: "Gruesa",  empresa: "HV" },
  { id: 17, volumen: 45,    material: "Gruesa",  empresa: "HV" },
  { id: 18, volumen: 88.8,  material: "",        empresa: "HV" },
  { id: 19, volumen: 86.9,  material: "",        empresa: "HV" },
]

export const EMPRESA_COLORS: Record<"HV" | "EC", string> = {
  HV: "bg-blue-500/15 text-blue-700 ring-blue-400/40",
  EC: "bg-green-500/15 text-green-700 ring-green-400/40",
}
