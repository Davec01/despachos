"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Clock, Truck, User, MapPin, CheckCircle2, Play, MoreVertical, Package, ShieldCheck } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { TOLVAS, EMPRESA_COLORS } from "@/lib/tolvas"

export type TruckStatus = "waiting" | "loading" | "dispatched" | "encarpando" | "encarpado"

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
  tolvaStock?: Record<number, number>
  onDispatch?: () => void
  onStartLoading?: () => void
  onSetTolva?: (tolva: number) => void
  onStartEncarpado?: () => void
  onEncarpado?: () => void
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
  encarpando: {
    label: "Encarpando",
    className: "bg-amber-500 text-white",
    icon: <ShieldCheck className="h-3 w-3" />,
  },
  encarpado: {
    label: "Encarpado",
    className: "bg-emerald-600 text-white",
    icon: <ShieldCheck className="h-3 w-3" />,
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
  tolvaStock,
  onDispatch,
  onStartLoading,
  onSetTolva,
  onStartEncarpado,
  onEncarpado,
}: TruckQueueCardProps) {
  const hasDims = [alto, ancho, largo, muerto, capacidad].some(v => v != null)
  const config = statusConfig[status]

  // Solo tolvas cuyo material coincide con el material que trae la volqueta.
  // Si no hay material o ninguna tolva coincide, se muestran todas.
  const matchingTolvas = material
    ? TOLVAS.filter(t => t.material && material.toLowerCase().includes(t.material.toLowerCase()))
    : []
  const tolvasToShow = matchingTolvas.length > 0 ? matchingTolvas : TOLVAS

  return (
    <Card className={`transition-all duration-200 ${status === "loading" ? "ring-2 ring-primary" : ""}`}>
      <CardContent className="p-3">

        {/* ── Fila superior: número + placa + badges + menú ── */}
        <div className="flex items-center gap-2 mb-2">
          {/* Número de posición */}
          <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-sm ${
            status === "loading"
              ? "bg-primary text-primary-foreground"
              : status === "dispatched"
              ? "bg-secondary text-secondary-foreground"
              : "bg-accent text-accent-foreground"
          }`}>
            {position}
          </div>

          {/* Placa */}
          <div className="flex items-center gap-1.5 min-w-0">
            <Truck className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <span className="font-bold text-base">{plateNumber}</span>
          </div>

          {/* Badges */}
          <div className="flex items-center gap-1.5 flex-wrap flex-1">
            <Badge className={`${config.className} flex items-center gap-1 text-xs`}>
              {config.icon}
              {config.label}
            </Badge>
            {tolva != null ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-700 ring-1 ring-amber-400/40">
                T{tolva}
              </span>
            ) : status !== "dispatched" && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-destructive/10 text-destructive ring-1 ring-destructive/30">
                Sin tolva
              </span>
            )}
          </div>

          {/* Menú */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0">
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

        {/* ── Info del conductor y viaje ── */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm mb-2 pl-10">
          <div className="flex items-center gap-1.5 text-muted-foreground min-w-0">
            <User className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">{driverName}</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Clock className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="font-medium">{arrivalTime}</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground min-w-0 col-span-2">
            <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">{destination}</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap col-span-2">
            {material && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#a0642f]/10 text-[#a0642f]">
                {material}
              </span>
            )}
            {cantidad_m3 != null && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-blue-500/10 text-blue-600">
                <Package className="h-3 w-3" />
                {cantidad_m3} m³
              </span>
            )}
          </div>
        </div>

        {/* ── Dimensiones ── */}
        {hasDims && (
          <div className="pl-10 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground mb-2">
            {alto     != null && <span><span className="font-medium text-foreground">Alto</span> {alto}m</span>}
            {ancho    != null && <span><span className="font-medium text-foreground">Ancho</span> {ancho}m</span>}
            {largo    != null && <span><span className="font-medium text-foreground">Largo</span> {largo}m</span>}
            {muerto   != null && <span><span className="font-medium text-foreground">Muerto</span> {muerto}m</span>}
            {capacidad!= null && <span><span className="font-medium text-foreground">Cap.</span> {capacidad}m³</span>}
          </div>
        )}

        {/* ── Botón de acción ── */}
        {(status === "waiting" || status === "loading" || status === "dispatched" || status === "encarpando") && (
          <div className="pl-10 mb-2">
            {status === "waiting" && (
              <Button
                size="sm"
                onClick={onStartLoading}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Play className="h-4 w-4 mr-1.5" />
                Iniciar Carga
              </Button>
            )}
            {status === "loading" && (
              <Button
                size="sm"
                onClick={onDispatch}
                className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground"
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                Finalizar Carga
              </Button>
            )}
            {status === "dispatched" && (
              <Button
                size="sm"
                onClick={onStartEncarpado}
                className="w-full bg-amber-500 hover:bg-amber-500/90 text-white"
              >
                <ShieldCheck className="h-4 w-4 mr-1.5" />
                Iniciar Encarpado
              </Button>
            )}
            {status === "encarpando" && (
              <Button
                size="sm"
                onClick={onEncarpado}
                className="w-full bg-emerald-600 hover:bg-emerald-600/90 text-white"
              >
                <ShieldCheck className="h-4 w-4 mr-1.5" />
                Finalizar Encarpado
              </Button>
            )}
          </div>
        )}

        {/* ── Selector de tolva ── */}
        {(status === "waiting" || status === "loading") && onSetTolva && (
          <div className="pl-10 border-t border-border pt-2">
            <p className="text-xs text-muted-foreground mb-1.5 font-medium">Asignar tolva:</p>
            <div className="border rounded-md overflow-hidden">
              <div className="grid grid-cols-5 text-xs font-semibold text-muted-foreground bg-muted/60 px-2 py-1">
                <span>N°</span>
                <span>Vol.</span>
                <span>Material</span>
                <span>Estado</span>
                <span>Emp.</span>
              </div>
              <div className="max-h-44 overflow-y-auto divide-y divide-border/40">
                {tolvasToShow.map((t) => {
                  const existencia = tolvaStock?.[t.id]
                  return (
                    <button
                      key={t.id}
                      onClick={() => onSetTolva(t.id)}
                      className={`w-full grid grid-cols-5 items-center text-xs px-2 py-1.5 transition-colors text-left ${
                        tolva === t.id
                          ? "bg-amber-500 text-white font-semibold"
                          : "hover:bg-muted"
                      }`}
                    >
                      <span className="font-bold">T{t.id}</span>
                      <span>{t.volumen}</span>
                      <span className="truncate pr-1">{t.material || "—"}</span>
                      <span className={existencia === 0 ? (tolva === t.id ? "" : "text-destructive") : ""}>
                        {existencia != null ? `${existencia} m³` : "—"}
                      </span>
                      <span>
                        <span className={`inline-flex px-1.5 py-0.5 rounded text-xs font-bold ring-1 ${
                          tolva === t.id
                            ? "bg-white/20 text-white ring-white/30"
                            : EMPRESA_COLORS[t.empresa]
                        }`}>
                          {t.empresa}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

      </CardContent>
    </Card>
  )
}
