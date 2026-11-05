"use client"

import { Clock, Truck, CheckCircle2, Timer } from "lucide-react"

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  description?: string
  accentColor: string
}

function StatCard({ title, value, icon, description, accentColor }: StatCardProps) {
  return (
    <div
      className="relative overflow-hidden rounded-lg border border-border bg-card p-3 shadow-sm sm:p-4"
      style={{ borderLeftWidth: 4, borderLeftColor: accentColor }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {title}
          </p>
          <p className="mt-1 text-2xl font-bold leading-none tabular-nums text-foreground sm:text-3xl">
            {value}
          </p>
          {description && (
            <p className="mt-1.5 hidden text-xs text-muted-foreground sm:block">{description}</p>
          )}
        </div>
        <div
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md"
          style={{ backgroundColor: `${accentColor}1a`, color: accentColor }}
        >
          {icon}
        </div>
      </div>
    </div>
  )
}

interface DispatchStatsProps {
  totalWaiting: number
  totalLoading: number
  totalDispatched: number
  avgWaitTime: string
}

export function DispatchStats({ totalWaiting, totalLoading, totalDispatched, avgWaitTime }: DispatchStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <StatCard
        title="En Espera"
        value={totalWaiting}
        icon={<Clock className="h-4 w-4" />}
        description="Volquetas en cola"
        accentColor="#0c3246"
      />
      <StatCard
        title="Cargando"
        value={totalLoading}
        icon={<Truck className="h-4 w-4" />}
        description="En proceso"
        accentColor="#ff8000"
      />
      <StatCard
        title="Despachados"
        value={totalDispatched}
        icon={<CheckCircle2 className="h-4 w-4" />}
        description="Hoy"
        accentColor="#87b441"
      />
      <StatCard
        title="T. Promedio"
        value={avgWaitTime}
        icon={<Timer className="h-4 w-4" />}
        description="De espera"
        accentColor="#a38c69"
      />
    </div>
  )
}
