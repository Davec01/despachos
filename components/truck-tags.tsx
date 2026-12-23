import type { TruckStatus } from "@/components/truck-queue-card"
import { STAGES, STAGE_INDEX } from "@/lib/stages"
import type { Destino } from "@/lib/destinos"

/** Placa con estilo de matrícula. */
export function PlateTag({ plate, size = "sm" }: { plate: string; size?: "sm" | "lg" }) {
  return (
    <span
      className={`inline-block rounded border-[1.5px] border-accent bg-[#fdf7e3] font-mono font-bold uppercase tracking-wider text-accent ${
        size === "lg" ? "px-2.5 py-1 text-base" : "px-2 py-0.5 text-sm"
      }`}
    >
      {plate}
    </span>
  )
}

/** Lugar de la planta al que va la volqueta. */
export function DestinoTag({ destino }: { destino: Destino | null }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        destino ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
      }`}
    >
      {destino ?? "Sin destino"}
    </span>
  )
}

/** Etiqueta de la etapa del proceso. */
export function StagePill({ status }: { status: TruckStatus }) {
  const s = STAGES[STAGE_INDEX[status]]
  return (
    <span
      className="inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold text-accent"
      style={{ background: s.soft, boxShadow: `inset 0 0 0 1px ${s.color}` }}
    >
      {s.label}
    </span>
  )
}
