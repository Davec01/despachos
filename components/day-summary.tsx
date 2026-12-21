"use client"

import { TOLVAS_CON_NIVEL } from "@/lib/tolvas"

interface DaySummaryProps {
  dispatchedCount: number
  dispatchedM3: number
  avgWaitTime: string
  inProcess: number
  tolvaStock: Record<number, number>
}

export function DaySummary({ dispatchedCount, dispatchedM3, avgWaitTime, inProcess, tolvaStock }: DaySummaryProps) {
  const tolvas = TOLVAS_CON_NIVEL
    .filter(t => tolvaStock[t.id] != null)
    .map(t => {
      const stock = tolvaStock[t.id]
      const pct = Math.max(0, Math.min(100, Math.round((stock / t.volumen) * 100)))
      const color = pct < 20 ? "#c2410c" : pct < 40 ? "#e0a32e" : "#87b441"
      return { ...t, stock, pct, color }
    })

  return (
    <aside aria-label="Resumen del día" className="flex flex-col gap-4">
      <div className="rounded-xl bg-accent p-5 text-accent-foreground shadow-sm">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/70">Despachados hoy</p>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-5xl font-bold leading-none tracking-tight tabular-nums">{dispatchedCount}</span>
          <span className="text-sm text-white/75">
            volquetas · {dispatchedM3.toLocaleString("es-CO")} m³
          </span>
        </div>
        <div className="my-4 h-px bg-white/15" />
        <div className="grid grid-cols-2 gap-3 text-[13px]">
          <div>
            <p className="text-white/70">Espera promedio</p>
            <p className="mt-0.5 text-xl font-bold">{avgWaitTime}</p>
          </div>
          <div>
            <p className="text-white/70">En proceso</p>
            <p className="mt-0.5 text-xl font-bold tabular-nums">{inProcess}</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-[15px] font-bold">Existencias en tolvas</h2>
        {tolvas.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Sin datos de existencias.</p>
        ) : (
          <div className="mt-4 flex max-h-[420px] flex-col gap-3.5 overflow-y-auto pr-1">
            {tolvas.map(t => (
              <div key={t.id}>
                <div className="mb-1.5 flex justify-between gap-2 text-[13px]">
                  <span>
                    <strong>T{t.plano}</strong>
                    {t.material && <> · {t.material}</>}
                    <span className="ml-1 text-xs text-muted-foreground">{t.empresa}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {t.stock.toLocaleString("es-CO")} / {t.volumen.toLocaleString("es-CO")} m³
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#efe9de]">
                  <div className="h-full rounded-full" style={{ width: `${t.pct}%`, background: t.color }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}
