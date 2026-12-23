"use client"

import { Container, Droplets, Factory, HelpCircle, type LucideIcon } from "lucide-react"
import { DESTINOS, type Destino } from "@/lib/destinos"
import { STAGES } from "@/lib/stages"
import type { Camion } from "@/lib/visitante"

/** Filtro por destino: uno de los tres lugares o las que llegaron sin destino. */
export type FiltroDestino = Destino | "sin_destino"

const ICONOS: Record<FiltroDestino, LucideIcon> = {
  "Tolvas": Container,
  "Trituradora": Factory,
  "Tanques de recuperación": Droplets,
  sin_destino: HelpCircle,
}

export function coincideDestino(truck: Camion, filtro: FiltroDestino) {
  return filtro === "sin_destino" ? truck.destino === null : truck.destino === filtro
}

interface DestinationPanelProps {
  trucks: Camion[]
  selected: FiltroDestino | null
  onSelect: (destino: FiltroDestino) => void
}

/** Un botón por destino, con cuántas volquetas hay en cada estado. */
export function DestinationPanel({ trucks, selected, onSelect }: DestinationPanelProps) {
  const haySinDestino = trucks.some(t => t.destino === null)
  // "Sin destino" solo aparece si hay alguna (o si está elegido, para poder quitarlo)
  const opciones: FiltroDestino[] = [
    ...DESTINOS,
    ...(haySinDestino || selected === "sin_destino" ? (["sin_destino"] as const) : []),
  ]

  return (
    <section
      aria-label="Volquetas por destino"
      className={`grid gap-3 sm:grid-cols-2 ${opciones.length === 4 ? "xl:grid-cols-4" : "lg:grid-cols-3"}`}
    >
      {opciones.map(d => {
        const Icono = ICONOS[d]
        const activo = selected === d
        const propias = trucks.filter(t => coincideDestino(t, d))
        return (
          <button
            key={d}
            type="button"
            aria-pressed={activo}
            onClick={() => onSelect(d)}
            className={`rounded-xl border bg-card p-4 text-left shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              activo ? "border-primary ring-2 ring-primary" : "border-border hover:bg-muted/40"
            }`}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2 text-[15px] font-bold">
                <Icono className="h-5 w-5 flex-shrink-0 text-accent" />
                {d === "sin_destino" ? "Sin destino" : d}
              </span>
              <span className="text-2xl font-bold leading-none tabular-nums">{propias.length}</span>
            </span>
            <span className="mt-3 flex flex-col gap-1">
              {/* En el celular solo se ven los estados que tienen volquetas */}
              {STAGES.map(s => {
                const n = propias.filter(t => t.status === s.status).length
                return (
                  <span
                    key={s.status}
                    className={`items-center gap-2 text-[13px] ${n === 0 ? "hidden text-muted-foreground sm:flex" : "flex font-semibold"}`}
                  >
                    <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ background: s.color }} />
                    <span className="flex-1">{s.label}</span>
                    <span className="tabular-nums">{n}</span>
                  </span>
                )
              })}
            </span>
          </button>
        )
      })}
    </section>
  )
}
