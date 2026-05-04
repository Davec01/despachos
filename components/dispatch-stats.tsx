"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Clock, Truck, CheckCircle2, Timer } from "lucide-react"

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  description?: string
  accentColor?: string
}

function StatCard({ title, value, icon, description, accentColor }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <div 
            className="p-3 rounded-lg" 
            style={{ backgroundColor: accentColor ? `${accentColor}20` : undefined }}
          >
            <div style={{ color: accentColor }}>{icon}</div>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
            {description && (
              <p className="text-xs text-muted-foreground">{description}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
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
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        title="En Espera"
        value={totalWaiting}
        icon={<Clock className="h-5 w-5" />}
        description="Volquetas en cola"
        accentColor="#0c3246"
      />
      <StatCard
        title="Cargando"
        value={totalLoading}
        icon={<Truck className="h-5 w-5" />}
        description="En proceso"
        accentColor="#ff8000"
      />
      <StatCard
        title="Despachados"
        value={totalDispatched}
        icon={<CheckCircle2 className="h-5 w-5" />}
        description="Hoy"
        accentColor="#87b441"
      />
      <StatCard
        title="Tiempo Promedio"
        value={avgWaitTime}
        icon={<Timer className="h-5 w-5" />}
        description="De espera"
        accentColor="#a38c69"
      />
    </div>
  )
}
