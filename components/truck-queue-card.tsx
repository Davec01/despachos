"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Clock, Truck, User, MapPin, CheckCircle2, Play, MoreVertical, Package, ShieldCheck } from "lucide-react"
import { PlateTag, StagePill } from "@/components/truck-tags"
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
  /** Cancela el turno: la volqueta sale del despacho (el registro se conserva en la base). */
  onCancel?: () => void
  /** Solo muestra el estado: oculta botones de acción, selector de tolva y menú. */
  readOnly?: boolean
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
  onCancel,
  readOnly = false,
}: TruckQueueCardProps) {
  const [confirmCancel, setConfirmCancel] = useState(false)
  const hasDims = [alto, ancho, largo, muerto, capacidad].some(v => v != null)

  // Solo tolvas cuyo material coincide con el material que trae la volqueta.
  // Si no hay material o ninguna tolva coincide, se muestran todas.
  const matchingTolvas = material
    ? TOLVAS.filter(t => t.material && material.toLowerCase().includes(t.material.toLowerCase()))
    : []
  const tolvasToShow = matchingTolvas.length > 0 ? matchingTolvas : TOLVAS

  return (
    <Card
      className={`gap-0 overflow-hidden rounded-xl py-0 shadow-sm transition-shadow duration-200 hover:shadow-md ${status === "loading" ? "ring-1 ring-primary/50" : ""}`}
    >
      <CardContent className="p-3 sm:p-4">

        {/* ── Fila superior: número + placa + badges + menú ── */}
        <div className="flex items-center gap-2.5 mb-2">
          {/* Número de posición */}
          <div className="w-8 h-8 rounded-md flex-shrink-0 flex items-center justify-center bg-muted/60 font-semibold text-sm tabular-nums text-foreground">
            {position}
          </div>

          {/* Placa */}
          <div className="flex items-center gap-1.5 min-w-0">
            <Truck className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <PlateTag plate={plateNumber} />
          </div>

          {/* Badges */}
          <div className="flex items-center gap-1.5 flex-wrap flex-1">
            <StagePill status={status} />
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
          {!readOnly && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Ver detalles</DropdownMenuItem>
              <DropdownMenuItem>Editar información</DropdownMenuItem>
              {onCancel && (
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onSelect={() => setConfirmCancel(true)}
                >
                  Cancelar turno
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          )}
        </div>

        {/* ── Confirmación de cancelar turno ── */}
        {onCancel && (
          <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Cancelar el turno de {plateNumber}?</AlertDialogTitle>
                <AlertDialogDescription>
                  La volqueta sale del despacho. El registro se conserva en la base de datos.
                  {status !== "waiting" && tolva != null && (
                    <> El material ya descontado de la tolva T{tolva} no se devuelve a las existencias.</>
                  )}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>No, volver</AlertDialogCancel>
                <AlertDialogAction
                  onClick={onCancel}
                  className="bg-destructive text-white hover:bg-destructive/90"
                >
                  Sí, cancelar turno
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}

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
        {!readOnly && (status === "waiting" || status === "loading" || status === "dispatched" || status === "encarpando") && (
          <div className="pl-10 mb-2">
            {status === "waiting" && (
              <>
                <Button
                  size="sm"
                  onClick={onStartLoading}
                  disabled={tolva == null}
                  className="h-10 w-full bg-primary hover:bg-primary/90 font-semibold text-primary-foreground disabled:opacity-50"
                >
                  <Play className="h-4 w-4 mr-1.5" />
                  Iniciar Carga
                </Button>
                {tolva == null && (
                  <p className="mt-1.5 text-xs font-medium text-destructive">
                    Seleccione una tolva abajo para poder iniciar la carga
                  </p>
                )}
              </>
            )}
            {status === "loading" && (
              <Button
                size="sm"
                onClick={onDispatch}
                className="h-10 w-full bg-secondary hover:bg-secondary/90 font-semibold text-secondary-foreground"
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                Finalizar Carga
              </Button>
            )}
            {status === "dispatched" && (
              <Button
                size="sm"
                onClick={onStartEncarpado}
                className="h-10 w-full bg-[#e0a32e] hover:bg-[#e0a32e]/90 font-semibold text-accent"
              >
                <ShieldCheck className="h-4 w-4 mr-1.5" />
                Iniciar Encarpado
              </Button>
            )}
            {status === "encarpando" && (
              <Button
                size="sm"
                onClick={onEncarpado}
                className="h-10 w-full bg-accent hover:bg-accent/90 font-semibold text-accent-foreground"
              >
                <ShieldCheck className="h-4 w-4 mr-1.5" />
                Finalizar Encarpado
              </Button>
            )}
          </div>
        )}

        {/* ── Selector de tolva ── */}
        {!readOnly && (status === "waiting" || status === "loading") && onSetTolva && (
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
