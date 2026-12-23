"use client"

import type { TruckStatus } from "@/components/truck-queue-card"
import { STAGES, STAGE_INDEX } from "@/lib/stages"
import { ListOrdered } from "lucide-react"
import { etiquetaTolva } from "@/lib/tolvas"
import { DestinoTag, PlateTag, StagePill } from "@/components/truck-tags"
import { usaTolva, type Destino } from "@/lib/destinos"

export interface ProcessRow {
  id: string
  plateNumber: string
  driverName: string
  destination: string
  destino: Destino | null
  material: string
  cantidad_m3: number | null
  tolva: number | null
  arrivalTime: string
  status: TruckStatus
  material2?: string | null
  cantidad_m3_2?: number | null
  tolva2?: number | null
}

/** Material 1 y, si existe, material 2 de una fila. */
function materialesDe(r: ProcessRow) {
  return [
    { n: 1, material: r.material, cantidad: r.cantidad_m3, tolva: r.tolva },
    ...(r.material2 ? [{ n: 2, material: r.material2, cantidad: r.cantidad_m3_2 ?? null, tolva: r.tolva2 ?? null }] : []),
  ]
}

interface ProcessTableProps {
  rows: ProcessRow[]
  filter: TruckStatus | null
  onClearFilter: () => void
  loading?: boolean
}

export function ProcessTable({ rows, filter, onClearFilter, loading }: ProcessTableProps) {
  const filterLabel = filter ? STAGES[STAGE_INDEX[filter]].label : null

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4">
        <div>
          <h2 className="text-base font-bold">Estado del proceso</h2>
          <p className="text-[13px] text-muted-foreground">
            {filterLabel
              ? `Filtrado por etapa: ${filterLabel}`
              : "Todas las volquetas del día, en orden de llegada"}
          </p>
        </div>
        {filter && (
          <button
            type="button"
            onClick={onClearFilter}
            className="h-9 rounded-md border border-border bg-card px-3 text-[13px] font-semibold hover:bg-muted/40"
          >
            Ver todas
          </button>
        )}
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Cargando volquetas...</p>
      ) : rows.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          <ListOrdered className="mx-auto mb-4 h-12 w-12 opacity-50" />
          <p className="text-lg font-medium">No hay volquetas en proceso</p>
          <p className="text-sm">Registre una nueva volqueta para comenzar</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead>
              <tr className="bg-[#faf8f4] text-left text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                <th className="px-5 py-2.5 font-semibold">#</th>
                <th className="px-3 py-2.5 font-semibold">Placa / Destino</th>
                <th className="px-3 py-2.5 font-semibold">Conductor</th>
                <th className="px-3 py-2.5 font-semibold">Material</th>
                <th className="px-3 py-2.5 font-semibold">Tolva</th>
                <th className="px-3 py-2.5 font-semibold">Llegada</th>
                <th className="px-3 py-2.5 pr-5 font-semibold">Etapa</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const idx = STAGE_INDEX[r.status]
                const s = STAGES[idx]
                return (
                  <tr key={r.id} className="border-t border-border/50 hover:bg-[#faf8f4]">
                    <td className="px-5 py-3.5 tabular-nums text-muted-foreground">{i + 1}</td>
                    <td className="px-3 py-3.5">
                      <div className="flex flex-col items-start gap-1.5">
                        <PlateTag plate={r.plateNumber} />
                        <DestinoTag destino={r.destino} />
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="font-semibold">{r.driverName}</div>
                      <div className="text-xs text-muted-foreground">{r.destination}</div>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex flex-col gap-1">
                        {materialesDe(r).map(m => (
                          <div key={m.n}>
                            <div>{m.material || "—"}</div>
                            {m.cantidad != null && (
                              <div className="text-xs tabular-nums text-muted-foreground">{m.cantidad} m³</div>
                            )}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        {!usaTolva(r.destino) ? (
                          <span className="text-xs text-muted-foreground">No aplica</span>
                        ) : materialesDe(r).map(m =>
                          m.tolva != null ? (
                            <span key={m.n} title={etiquetaTolva(m.tolva)?.titulo} className="inline-block rounded bg-[#e9eef1] px-2 py-0.5 text-xs font-bold text-accent">
                              {etiquetaTolva(m.tolva)?.texto}
                            </span>
                          ) : (
                            <span key={m.n} className="text-xs text-destructive">Sin tolva</span>
                          )
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 tabular-nums">{r.arrivalTime}</td>
                    <td className="px-3 py-3.5 pr-5">
                      <div className="flex items-center gap-2.5">
                        <div className="grid grid-cols-5 gap-[3px]" aria-hidden="true">
                          {STAGES.map((_, j) => (
                            <span
                              key={j}
                              className="block h-1.5 w-3.5 rounded-full"
                              style={{ background: j <= idx ? s.color : "#e8e1d3" }}
                            />
                          ))}
                        </div>
                        <StagePill status={r.status} />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
