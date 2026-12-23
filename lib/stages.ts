import type { TruckStatus } from "@/components/truck-queue-card"

export interface Stage {
  status: TruckStatus
  label: string
  hint: string
  /** Color fuerte de la etapa (punto, barra, borde) */
  color: string
  /** Fondo suave de la etapa */
  soft: string
  /** Color de texto sobre `color` */
  fg: string
}

/** Etapas del proceso, en orden. */
export const STAGES: Stage[] = [
  { status: "waiting",    label: "En espera",  hint: "en cola",      color: "#a38c69", soft: "#f1ebdf", fg: "#0c3246" },
  { status: "loading",    label: "Cargando",   hint: "en carga",     color: "#ff8000", soft: "#ffefdc", fg: "#0c3246" },
  { status: "dispatched", label: "Cargado",    hint: "por encarpar", color: "#87b441", soft: "#edf4e2", fg: "#0c3246" },
  { status: "encarpando", label: "Encarpando", hint: "en patio",     color: "#e0a32e", soft: "#fbf1dc", fg: "#0c3246" },
  { status: "encarpado",  label: "Despachado", hint: "hoy",          color: "#0c3246", soft: "#e3e9ed", fg: "#ffffff" },
]

export const STAGE_INDEX: Record<TruckStatus, number> = Object.fromEntries(
  STAGES.map((s, i) => [s.status, i])
) as Record<TruckStatus, number>
