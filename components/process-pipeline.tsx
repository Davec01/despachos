"use client"

import type { TruckStatus } from "@/components/truck-queue-card"
import { STAGES } from "@/lib/stages"

interface ProcessPipelineProps {
  counts: Record<TruckStatus, number>
  selected: TruckStatus | null
  onSelect: (status: TruckStatus) => void
}

export function ProcessPipeline({ counts, selected, onSelect }: ProcessPipelineProps) {
  return (
    <section
      aria-label="Flujo del proceso"
      className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-2 shadow-sm sm:grid-cols-3 lg:grid-cols-5"
    >
      {STAGES.map((s, i) => {
        const active = selected === s.status
        return (
          <button
            key={s.status}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(s.status)}
            className="rounded-lg border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            style={
              active
                ? { background: s.color, color: s.fg, borderColor: s.color }
                : { background: s.soft, color: "#0c3246", borderColor: "transparent" }
            }
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-80">
                Paso {i + 1}
              </span>
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: active ? s.fg : s.color }}
              />
            </div>
            <div className="mt-2 text-sm font-semibold sm:text-[15px]">{s.label}</div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-3xl font-bold leading-none tracking-tight tabular-nums">
                {counts[s.status] ?? 0}
              </span>
              <span className="text-xs opacity-80">{s.hint}</span>
            </div>
          </button>
        )
      })}
    </section>
  )
}
