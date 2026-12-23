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
import { Clock, Truck, User, MapPin, CheckCircle2, Play, MoreVertical, ShieldCheck } from "lucide-react"
import { DestinoTag, PlateTag, StagePill } from "@/components/truck-tags"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { tolvasParaMaterial, etiquetaTolva, EMPRESA_COLORS } from "@/lib/tolvas"
import { usaTolva } from "@/lib/destinos"
import type { Camion, EstadoCarga } from "@/lib/visitante"

export type { TruckStatus } from "@/lib/visitante"

interface TruckQueueCardProps {
  position: number
  truck: Camion
  tolvaStock?: Record<number, number>
  onSetTolva?: (tolva: number) => void
  onSetTolva2?: (tolva: number) => void
  /** Iniciar la carga de un material (1 o 2) */
  onStartLoading?: (material: 1 | 2) => void
  /** Finalizar la carga en curso (1 o 2) */
  onDispatch?: () => void
  onStartEncarpado?: () => void
  onEncarpado?: () => void
  /** Cancela el turno: la volqueta sale del despacho (el registro se conserva en la base). */
  onCancel?: () => void
  /** Solo muestra el estado: oculta botones de acción, selector de tolva y menú. */
  readOnly?: boolean
}

const ESTADO_CARGA: Record<EstadoCarga, { texto: string; clase: string }> = {
  pendiente: { texto: "Pendiente", clase: "bg-muted text-muted-foreground" },
  cargando: { texto: "Cargando", clase: "bg-[#ffefdc] text-accent ring-1 ring-primary" },
  cargada: { texto: "Cargada", clase: "bg-[#edf4e2] text-accent ring-1 ring-secondary" },
}

export function TruckQueueCard({
  position,
  truck,
  tolvaStock,
  onSetTolva,
  onSetTolva2,
  onStartLoading,
  onDispatch,
  onStartEncarpado,
  onEncarpado,
  onCancel,
  readOnly = false,
}: TruckQueueCardProps) {
  const [confirmCancel, setConfirmCancel] = useState(false)
  // Con 2 materiales en espera: cuál se cargará primero (lo elige el operador)
  const [elegido, setElegido] = useState<1 | 2>(1)
  const { status, totalCargas, cargaActual, cargando, materialEnCurso, materialSiguiente } = truck
  const dosCargas = totalCargas === 2
  // Trituradora y Tanques siguen los mismos pasos, pero sin tolva
  const conTolva = usaTolva(truck.destino)
  const deDos = (n: number) => (dosCargas ? ` (${n} de 2)` : "")
  const eligiendoOrden = dosCargas && status === "waiting" && !readOnly
  const hasDims = [truck.alto, truck.ancho, truck.largo, truck.muerto, truck.capacidad].some(v => v != null)

  const datosMaterial = (n: 1 | 2) =>
    n === 1
      ? { n, nombre: truck.material, cantidad: truck.cantidad_m3, tolva: truck.tolva, estado: truck.cargas[0], onSetTolva }
      : { n, nombre: truck.material2 ?? "", cantidad: truck.cantidad_m3_2, tolva: truck.tolva2, estado: truck.cargas[1] ?? "pendiente", onSetTolva: onSetTolva2 }

  // Orden en pantalla: el que va (o fue) primero arriba, con el número 1
  const primero: 1 | 2 = status === "waiting" ? elegido : truck.primerMaterial
  const materiales = dosCargas
    ? [datosMaterial(primero), datosMaterial(primero === 1 ? 2 : 1)]
    : [datosMaterial(1)]

  // Material sobre el que actúan el botón y el selector de tolva
  const objetivo: 1 | 2 | null =
    status === "waiting" ? (dosCargas ? elegido : 1) : materialEnCurso ?? materialSiguiente
  const mat = objetivo ? datosMaterial(objetivo) : null
  const sufijoMaterial = dosCargas && mat ? ` · ${mat.nombre}` : ""

  const selector =
    conTolva && mat && mat.onSetTolva && (status === "waiting" || status === "loading")
      ? {
          titulo: dosCargas ? `Tolva de ${mat.nombre}` : "Asignar tolva",
          material: mat.nombre,
          valor: mat.tolva,
          onSelect: mat.onSetTolva,
        }
      : null

  return (
    <Card
      className={`gap-0 overflow-hidden rounded-xl py-0 shadow-sm transition-shadow duration-200 hover:shadow-md ${status === "loading" && cargando ? "ring-1 ring-primary/50" : ""}`}
    >
      <CardContent className="p-3 sm:p-4">

        {/* ── Fila superior: número + placa + estado + menú ── */}
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-8 h-8 rounded-md flex-shrink-0 flex items-center justify-center bg-muted/60 font-semibold text-sm tabular-nums text-foreground">
            {position}
          </div>

          <div className="flex items-center gap-1.5 min-w-0">
            <Truck className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <PlateTag plate={truck.plateNumber} />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap flex-1">
            <DestinoTag destino={truck.destino} />
            <StagePill status={status} />
            {dosCargas && (status === "waiting" || status === "loading") && (
              <span className="inline-flex items-center rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
                Carga {cargaActual} de 2
              </span>
            )}
          </div>

          {!readOnly && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0" aria-label="Más opciones">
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
                <AlertDialogTitle>¿Cancelar el turno de {truck.plateNumber}?</AlertDialogTitle>
                <AlertDialogDescription>
                  La volqueta sale del despacho. El registro se conserva en la base de datos.
                  {status !== "waiting" && (
                    <> El material ya descontado de las tolvas no se devuelve a las existencias.</>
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

        {/* ── Conductor y viaje ── */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm mb-2 pl-10">
          <div className="flex items-center gap-1.5 text-muted-foreground min-w-0">
            <User className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">{truck.driverName}</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Clock className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="font-medium">{truck.arrivalTime}</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground min-w-0 col-span-2">
            <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">{truck.destination}</span>
          </div>
        </div>

        {/* ── Materiales (1 o 2), en orden de carga, con su tolva y estado ── */}
        <div className="pl-10 mb-2">
          {eligiendoOrden && (
            <p className="mb-1 text-xs text-muted-foreground">Toque el material que quiere cargar primero:</p>
          )}
          <ul className="flex flex-col gap-1">
            {materiales.map((m, i) => {
              const contenido = (
                <>
                  {dosCargas && (
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-accent-foreground">
                      {i + 1}
                    </span>
                  )}
                  <span className="rounded px-2 py-0.5 font-medium bg-[#a0642f]/10 text-[#7a4a20]">{m.nombre || "—"}</span>
                  {m.cantidad != null && (
                    <span className="rounded px-2 py-0.5 font-medium bg-blue-500/10 text-blue-700 tabular-nums">{m.cantidad} m³</span>
                  )}
                  {!conTolva ? null : m.tolva != null ? (
                    <span title={etiquetaTolva(m.tolva)?.titulo} className="rounded-full px-2 py-0.5 font-semibold bg-[#e9eef1] text-accent">{etiquetaTolva(m.tolva)?.texto}</span>
                  ) : m.estado !== "cargada" && (
                    <span className="rounded-full px-2 py-0.5 font-semibold bg-destructive/10 text-destructive ring-1 ring-destructive/30">Sin tolva</span>
                  )}
                  {dosCargas && (
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${ESTADO_CARGA[m.estado].clase}`}>
                      {m.estado === "cargada" && <CheckCircle2 className="mr-0.5 inline h-3 w-3" />}
                      {ESTADO_CARGA[m.estado].texto}
                    </span>
                  )}
                </>
              )
              return (
                <li key={m.n}>
                  {eligiendoOrden ? (
                    <button
                      type="button"
                      onClick={() => setElegido(m.n)}
                      aria-pressed={elegido === m.n}
                      className={`flex w-full flex-wrap items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-xs transition-colors ${
                        elegido === m.n ? "bg-primary/10 ring-1 ring-primary" : "hover:bg-muted/50"
                      }`}
                    >
                      {contenido}
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 px-1.5 py-1 text-xs">{contenido}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>

        {/* ── Dimensiones ── */}
        {hasDims && (
          <div className="pl-10 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground mb-2">
            {truck.alto      != null && <span><span className="font-medium text-foreground">Alto</span> {truck.alto}m</span>}
            {truck.ancho     != null && <span><span className="font-medium text-foreground">Ancho</span> {truck.ancho}m</span>}
            {truck.largo     != null && <span><span className="font-medium text-foreground">Largo</span> {truck.largo}m</span>}
            {truck.muerto    != null && <span><span className="font-medium text-foreground">Muerto</span> {truck.muerto}m</span>}
            {truck.capacidad != null && <span><span className="font-medium text-foreground">Cap.</span> {truck.capacidad}m³</span>}
          </div>
        )}

        {/* ── Botón de acción ── */}
        {!readOnly && status !== "encarpado" && (
          <div className="pl-10 mb-2">
            {/* Iniciar: en espera (material elegido) o el material que falta */}
            {mat && (status === "waiting" || (status === "loading" && !cargando)) && (
              <>
                <Button
                  size="sm"
                  onClick={() => onStartLoading?.(mat.n)}
                  disabled={conTolva && mat.tolva == null}
                  className="h-10 w-full bg-primary hover:bg-primary/90 font-semibold text-primary-foreground disabled:opacity-50"
                >
                  <Play className="h-4 w-4 mr-1.5" />
                  Iniciar Carga{sufijoMaterial}{deDos(cargaActual)}
                </Button>
                {conTolva && mat.tolva == null && (
                  <p className="mt-1.5 text-xs font-medium text-destructive">
                    Seleccione {dosCargas ? `la tolva de ${mat.nombre}` : "una tolva"} abajo para poder iniciar la carga
                  </p>
                )}
              </>
            )}
            {status === "loading" && cargando && (
              <Button
                size="sm"
                onClick={onDispatch}
                className="h-10 w-full bg-secondary hover:bg-secondary/90 font-semibold text-secondary-foreground"
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                Finalizar Carga{sufijoMaterial}{deDos(cargaActual)}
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

        {/* ── Selector de tolva de la carga actual ── */}
        {!readOnly && selector && (
          <TolvaSelector
            titulo={selector.titulo}
            material={selector.material}
            valor={selector.valor}
            onSelect={selector.onSelect}
            tolvaStock={tolvaStock}
          />
        )}

      </CardContent>
    </Card>
  )
}

function TolvaSelector({
  titulo,
  material,
  valor,
  onSelect,
  tolvaStock,
}: {
  titulo: string
  material: string
  valor: number | null
  onSelect: (tolva: number) => void
  tolvaStock?: Record<number, number>
}) {
  // Solo tolvas cuyo material coincide con el que se va a cargar.
  // Si no hay material o ninguna tolva coincide, se muestran todas.
  const tolvas = tolvasParaMaterial(material)

  return (
    <div className="pl-10 border-t border-border pt-2">
      <p className="text-xs text-muted-foreground mb-1.5 font-medium">
        {titulo}{material ? <> · <span className="text-foreground">{material}</span></> : null}
      </p>
      <div className="border rounded-md overflow-hidden">
        <div className="grid grid-cols-5 text-xs font-semibold text-muted-foreground bg-muted/60 px-2 py-1">
          <span>N° plano</span>
          <span>Vol.</span>
          <span>Material</span>
          <span>Estado</span>
          <span>Emp.</span>
        </div>
        <div className="max-h-44 overflow-y-auto divide-y divide-border/40">
          {tolvas.map(t => {
            const existencia = tolvaStock?.[t.id]
            const elegida = valor === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelect(t.id)}
                aria-pressed={elegida}
                className={`w-full grid grid-cols-5 items-center text-xs px-2 py-1.5 transition-colors text-left ${
                  elegida ? "bg-amber-500 text-white font-semibold" : "hover:bg-muted"
                }`}
              >
                <span className="font-bold">{etiquetaTolva(t.id)?.texto}</span>
                <span>{t.volumen}</span>
                <span className="truncate pr-1">{t.material || "—"}</span>
                <span className={existencia === 0 && !elegida ? "text-destructive" : ""}>
                  {existencia != null ? `${existencia} m³` : "—"}
                </span>
                <span>
                  <span className={`inline-flex px-1.5 py-0.5 rounded text-xs font-bold ring-1 ${
                    elegida ? "bg-white/20 text-white ring-white/30" : EMPRESA_COLORS[t.empresa]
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
  )
}
