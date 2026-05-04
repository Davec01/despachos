"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Clock, Truck, User, MapPin, CheckCircle2, Play, MoreVertical, Package } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { TOLVAS, EMPRESA_COLORS } from "@/lib/tolvas"

export type TruckStatus = "waiting" | "loading" | "dispatched"

interface TruckQueueCardProps {
  position: number
  plateNumber: string
  driverName: string
  arrivalTime: string
  destination: string
  material: string
  cantidad_m3?: number | null
  tolva?: number | null
  alto?: number | null
  ancho?: number | null
  largo?: number | null
  muerto?: number | null
  capacidad?: number | null
  status: TruckStatus
  onDispatch?: () => void
  onStartLoading?: () => void
  onSetTolva?: (tolva: number) => void
}

const statusConfig: Record<TruckStatus, { label: string; className: string; icon: React.ReactNode }> = {
  waiting: {
    label: "En espera",
    className: "bg-muted text-muted-foreground",
    icon: <Clock className="h-3 w-3" />,
  },
  loading: {
    label: "Cargando",
    className: "bg-primary text-primary-foreground",
    icon: <Play className="h-3 w-3" />,
  },
  dispatched: {
    label: "Despachado",
    className: "bg-secondary text-secondary-foreground",
    icon: <CheckCircle2 className="h-3 w-3" />,
  },
}

export function TruckQueueCard({
  position,
  plateNumber,
  driverName,
  arrivalTime,
  destination,
  material,
  cantidad_m3,
  tolva,
  alto,
  ancho,
  largo,
  muerto,
  capacidad,
  status,
  onDispatch,
  onStartLoading,
  onSetTolva,
}: TruckQueueCardProps) {
  const hasDims = [alto, ancho, largo, muerto, capacidad].some(v => v != null)
  const config = statusConfig[status]
  
  return (
    <Card className={`transition-all duration-200 hover:shadow-md ${status === "loading" ? "ring-2 ring-primary" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          {/* Position number */}
          <div className="flex-shrink-0">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${
              status === "loading" 
                ? "bg-primary text-primary-foreground" 
                : status === "dispatched"
                ? "bg-secondary text-secondary-foreground"
                : "bg-accent text-accent-foreground"
            }`}>
              {position}
            </div>
          </div>
          
          {/* Main info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-muted-foreground" />
                <span className="font-bold text-lg">{plateNumber}</span>
              </div>
              <Badge className={`${config.className} flex items-center gap-1`}>
                {config.icon}
                {config.label}
              </Badge>
              {tolva != null ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-700 ring-1 ring-amber-400/40">
                  Tolva {tolva}
                </span>
              ) : status !== "dispatched" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-destructive/10 text-destructive ring-1 ring-destructive/30">
                  Sin tolva
                </span>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <User className="h-3.5 w-3.5" />
                <span className="truncate">{driverName}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                <span>Llegada: {arrivalTime}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                <span className="truncate">{destination}</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#a0642f]/10 text-[#a0642f]">
                  {material}
                </span>
                {cantidad_m3 != null && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-blue-500/10 text-blue-600">
                    <Package className="h-3 w-3" />
                    {cantidad_m3} m³
                  </span>
                )}
              </div>
            </div>

            {/* Selector de tolva */}
            {status !== "dispatched" && onSetTolva && (
              <div className="mt-2 pt-2 border-t border-border">
                <p className="text-xs text-muted-foreground mb-1.5">Asignar tolva:</p>
                <div className="border rounded-md overflow-hidden">
                  <div className="grid grid-cols-4 text-xs font-semibold text-muted-foreground bg-muted/50 px-2 py-1">
                    <span>N°</span>
                    <span className="text-right">Vol.</span>
                    <span className="text-center">Material</span>
                    <span className="text-center">Emp.</span>
                  </div>
                  <div className="max-h-40 overflow-y-auto">
                    {TOLVAS.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => onSetTolva(t.id)}
                        className={`w-full grid grid-cols-4 items-center text-xs px-2 py-1 transition-colors text-left border-t border-border/40 ${
                          tolva === t.id
                            ? "bg-amber-500 text-white font-semibold"
                            : "hover:bg-muted"
                        }`}
                      >
                        <span className="font-bold">T{t.id}</span>
                        <span className="text-right">{t.volumen}</span>
                        <span className="text-center">{t.material || "—"}</span>
                        <span className="text-center">
                          <span className={`inline-flex px-1 rounded text-xs font-semibold ring-1 ${
                            tolva === t.id
                              ? "bg-white/20 text-white ring-white/30"
                              : EMPRESA_COLORS[t.empresa]
                          }`}>
                            {t.empresa}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Dimensiones del vehículo */}
            {hasDims && (
              <div className="mt-2 pt-2 border-t border-border flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {alto != null && (
                  <span><span className="font-medium text-foreground">Alto:</span> {alto} m</span>
                )}
                {ancho != null && (
                  <span><span className="font-medium text-foreground">Ancho:</span> {ancho} m</span>
                )}
                {largo != null && (
                  <span><span className="font-medium text-foreground">Largo:</span> {largo} m</span>
                )}
                {muerto != null && (
                  <span><span className="font-medium text-foreground">Muerto:</span> {muerto} m</span>
                )}
                {capacidad != null && (
                  <span><span className="font-medium text-foreground">Capacidad:</span> {capacidad} m³</span>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {status === "waiting" && (
              <Button 
                size="sm" 
                onClick={onStartLoading}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Play className="h-4 w-4 mr-1" />
                Cargar
              </Button>
            )}
            {status === "loading" && (
              <Button 
                size="sm" 
                onClick={onDispatch}
                className="bg-secondary hover:bg-secondary/90 text-secondary-foreground"
              >
                <CheckCircle2 className="h-4 w-4 mr-1" />
                Despachar
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>Ver detalles</DropdownMenuItem>
                <DropdownMenuItem>Editar información</DropdownMenuItem>
                <DropdownMenuItem className="text-destructive">Cancelar turno</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
