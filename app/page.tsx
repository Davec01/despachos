"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { DispatchHeader } from "@/components/dispatch-header"
import { ProcessPipeline } from "@/components/process-pipeline"
import { DestinationPanel, coincideDestino, type FiltroDestino } from "@/components/destination-panel"
import { ProcessTable } from "@/components/process-table"
import { DaySummary } from "@/components/day-summary"
import { STAGES } from "@/lib/stages"
import { TruckQueueCard } from "@/components/truck-queue-card"
import type { Camion, TruckStatus } from "@/lib/visitante"
import { RegisterTruckForm } from "@/components/register-truck-form"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Search, ListOrdered, Clock, CheckCircle2, ShieldCheck, RefreshCw } from "lucide-react"
import { toast } from "sonner"

/** Cada cuánto se consulta la base para ver si llegó algo nuevo */
const REFRESH_MS = 10_000

const tabTriggerClass =
  "group flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:gap-2 sm:text-sm data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=active]:shadow-sm"
const tabCountClass =
  "ml-0.5 min-w-5 rounded-full bg-muted px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-foreground group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground"

/** Volqueta tal como la entrega la API (ver lib/visitante.ts) */
type Truck = Camion

/** Datos del formulario de registro */
interface NuevaVolqueta {
  plateNumber: string
  driverName: string
  destination: string
  material: string
  cantidad_m3: number | null
  tolva: number | null
}

export default function DispatchPage() {
  const [trucks, setTrucks] = useState<Truck[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [avgWaitTime, setAvgWaitTime] = useState("-- min")
  const [tolvaStock, setTolvaStock] = useState<Record<number, number>>({})
  const [tab, setTab] = useState("queue")
  const [stageFilter, setStageFilter] = useState<TruckStatus | null>(null)
  const [destinoFilter, setDestinoFilter] = useState<FiltroDestino | null>(null)

  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  // IDs ya vistos, para avisar cuando entra una volqueta nueva
  const knownIds = useRef<Set<string> | null>(null)
  // Sube con cada acción del usuario. Una consulta automática que empezó antes
  // de una acción trae datos viejos y se descarta para no pisar lo elegido.
  const versionLocal = useRef(0)

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/visitantes/stats", { cache: "no-store" })
      if (!res.ok) return
      const data = await res.json()
      setAvgWaitTime(data.avgWaitTime)
    } catch {
      // mantiene el valor anterior si falla
    }
  }, [])

  const fetchTolvaStock = useCallback(async () => {
    try {
      const res = await fetch("/api/tolvas", { cache: "no-store" })
      if (!res.ok) return
      const data = await res.json()
      setTolvaStock(data.existencias ?? {})
    } catch {
      // mantiene el valor anterior si falla
    }
  }, [])

  const fetchTrucks = useCallback(async () => {
    const version = versionLocal.current
    try {
      const res = await fetch("/api/visitantes", { cache: "no-store" })
      if (!res.ok) throw new Error("Error al cargar")
      const data: Truck[] = await res.json()

      // Hubo una acción mientras llegaba la respuesta: datos viejos, se descartan
      if (version !== versionLocal.current) return

      // Aviso de volquetas nuevas (no en la primera carga)
      if (knownIds.current) {
        const nuevas = data.filter(t => !knownIds.current!.has(t.id))
        nuevas.forEach(t =>
          toast.success(`Nueva volqueta: ${t.plateNumber}`, {
            description: [t.material, t.cantidad_m3 != null ? `${t.cantidad_m3} m³` : null]
              .filter(Boolean)
              .join(" · "),
          })
        )
      }
      knownIds.current = new Set(data.map(t => t.id))

      setTrucks(data)
      setLastUpdated(new Date())
    } catch (err) {
      console.error("Error cargando volquetas:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  const refreshAll = useCallback(async () => {
    setRefreshing(true)
    await Promise.all([fetchTrucks(), fetchStats(), fetchTolvaStock()])
    setRefreshing(false)
  }, [fetchTrucks, fetchStats, fetchTolvaStock])

  useEffect(() => {
    refreshAll()
    // Consulta periódica mientras la pestaña está visible
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") refreshAll()
    }, REFRESH_MS)
    // Al volver a la pestaña o a la ventana, actualiza de inmediato
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshAll()
    }
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("focus", onVisible)
    return () => {
      clearInterval(interval)
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("focus", onVisible)
    }
  }, [refreshAll])

  const handleRegister = async (newTruck: NuevaVolqueta) => {
    try {
      const res = await fetch("/api/visitantes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTruck),
      })
      if (!res.ok) throw new Error("Error al registrar")
      const created: Truck = await res.json()
      knownIds.current?.add(created.id) // la registró este usuario: no avisar como nueva
      setTrucks(prev => [...prev, created])
    } catch (err) {
      console.error("Error registrando volqueta:", err)
    }
  }

  /**
   * Ejecuta una acción del proceso en el servidor y reemplaza la volqueta con
   * el estado que devuelve (el servidor decide si va en carga 1, carga 2, etc.).
   */
  const accion = async (
    id: string,
    body: Record<string, unknown>,
    mensajeError: string
  ): Promise<boolean> => {
    versionLocal.current++
    let ok = false
    try {
      const res = await fetch(`/api/visitantes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        toast.error(data?.error ?? mensajeError)
      } else {
        if (data?.truck) {
          setTrucks(prev => prev.map(t => (t.id === id ? data.truck : t)))
        }
        ok = true
      }
    } catch (err) {
      console.error(mensajeError, err)
      toast.error(mensajeError)
    } finally {
      versionLocal.current++ // descarta consultas que empezaron durante la acción
    }
    // Si falló, recarga para mostrar el estado real (y revertir lo marcado)
    if (!ok) fetchTrucks()
    return ok
  }

  // La tolva se marca en pantalla al instante; si el servidor la rechaza,
  // `accion` muestra el error y recarga las volquetas para revertirla.
  const handleSetTolva = (id: string, tolva: number) => {
    setTrucks(prev => prev.map(t => (t.id === id ? { ...t, tolva } : t)))
    return accion(id, { action: "set_tolva", tolva }, "No se pudo asignar la tolva")
  }

  const handleSetTolva2 = (id: string, tolva: number) => {
    setTrucks(prev => prev.map(t => (t.id === id ? { ...t, tolva2: tolva } : t)))
    return accion(id, { action: "set_tolva2", tolva }, "No se pudo asignar la tolva del material 2")
  }

  const handleStartLoading = async (id: string, material: 1 | 2) => {
    // Refleja el descuento de existencia hecho en el servidor
    if (await accion(id, { action: "start_loading", material }, "Error al iniciar carga")) fetchTolvaStock()
  }

  const handleDispatch = async (id: string) => {
    // Recalcula el promedio al terminar una carga
    if (await accion(id, { action: "dispatch" }, "Error al finalizar carga")) fetchStats()
  }

  const handleStartEncarpado = (id: string) =>
    accion(id, { action: "start_encarpado" }, "Error al iniciar encarpado")

  const handleEncarpado = (id: string) =>
    accion(id, { action: "encarpado" }, "Error al finalizar encarpado")

  // Cancelar turno: se quita del despacho; el registro queda en la base
  const handleCancel = async (id: string) => {
    const placa = trucks.find(t => t.id === id)?.plateNumber ?? ""
    versionLocal.current++
    try {
      const res = await fetch(`/api/visitantes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        toast.error(data?.error ?? "No se pudo cancelar el turno")
        return
      }
      versionLocal.current++ // que una consulta en curso no la vuelva a mostrar
      setTrucks(prev => prev.filter(t => t.id !== id))
      toast.success(`Turno cancelado${placa ? `: ${placa}` : ""}`)
    } catch (err) {
      console.error("Error cancelando turno:", err)
      toast.error("No se pudo cancelar el turno")
    }
  }

  // El destino elegido filtra las etapas y las pestañas; el resumen del día cuenta todo
  const destinoTrucks = destinoFilter ? trucks.filter(t => coincideDestino(t, destinoFilter)) : trucks

  const filteredTrucks = destinoTrucks.filter(truck =>
    truck.plateNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    truck.driverName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const waitingTrucks = filteredTrucks.filter(t => t.status === "waiting")
  const loadingTrucks = filteredTrucks.filter(t => t.status === "loading")
  const dispatchedTrucks = filteredTrucks.filter(t => t.status === "dispatched")
  const encarpandoTrucks = filteredTrucks.filter(t => t.status === "encarpando")
  // Carga: solo las que se están cargando.
  // Encarpado: solo las activas, ya cargadas (Iniciar Encarpado) y las que se encarpan.
  // Las terminadas solo se ven en "Estado del proceso" (historial del día).
  const cargaTabTrucks = loadingTrucks
  const encarpadoTabTrucks = [...dispatchedTrucks, ...encarpandoTrucks]

  // Tabla de proceso: en orden de llegada, filtrada por la etapa elegida
  const processRows = stageFilter
    ? filteredTrucks.filter(t => t.status === stageFilter)
    : filteredTrucks

  const stageCounts = Object.fromEntries(
    STAGES.map(s => [s.status, destinoTrucks.filter(t => t.status === s.status).length])
  ) as Record<TruckStatus, number>

  const dispatchedToday = trucks.filter(t => t.status === "encarpado")
  const dispatchedM3 = dispatchedToday.reduce(
    (sum, t) => sum + (t.cantidad_m3 ?? 0) + (t.cantidad_m3_2 ?? 0),
    0
  )

  // Clic en una etapa: abre "Estado del proceso" filtrado; otro clic quita el filtro
  const handleSelectStage = (status: TruckStatus) => {
    setStageFilter(prev => (prev === status ? null : status))
    setTab("queue")
  }

  // Clic en un destino: muestra solo sus volquetas; otro clic quita el filtro
  const handleSelectDestino = (destino: FiltroDestino) =>
    setDestinoFilter(prev => (prev === destino ? null : destino))

  return (
    <div className="min-h-screen bg-background">
      <DispatchHeader />

      <main className="container mx-auto px-4 py-6 sm:py-8">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#b35a00]">Operación diaria</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Panel de despachos</h1>
            <div className="mt-1.5 flex items-center gap-2 text-[13px] text-muted-foreground">
              <span aria-live="polite">
                {lastUpdated
                  ? `Actualizado ${lastUpdated.toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", second: "2-digit" })}`
                  : "Cargando…"}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={refreshAll}
                disabled={refreshing}
                className="inline-flex items-center gap-1 font-semibold text-accent hover:underline disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                Actualizar
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar placa o conductor"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-11 border-border bg-card pl-9"
              />
            </div>
            <RegisterTruckForm onRegister={handleRegister} tolvaStock={tolvaStock} />
          </div>
        </div>

        <div className="mb-4">
          <DestinationPanel trucks={trucks} selected={destinoFilter} onSelect={handleSelectDestino} />
        </div>

        <div className="mb-6">
          <ProcessPipeline counts={stageCounts} selected={stageFilter} onSelect={handleSelectStage} />
        </div>

        <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <div className="min-w-0 flex-1">
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <div className="mb-4 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-lg border border-border bg-card p-1 shadow-sm sm:inline-flex sm:w-fit">
            <TabsTrigger value="waiting" className={tabTriggerClass}>
              <Clock className="h-4 w-4" />
              En Espera
              <span className={tabCountClass}>{waitingTrucks.length}</span>
            </TabsTrigger>
            <TabsTrigger value="dispatched" className={tabTriggerClass}>
              <CheckCircle2 className="h-4 w-4" />
              Carga
              <span className={tabCountClass}>{cargaTabTrucks.length}</span>
            </TabsTrigger>
            <TabsTrigger value="encarpado" className={tabTriggerClass}>
              <ShieldCheck className="h-4 w-4" />
              Encarpado
              <span className={tabCountClass}>{encarpadoTabTrucks.length}</span>
            </TabsTrigger>
          </TabsList>

          <TabsList className="h-auto w-full rounded-lg border border-border bg-card p-1 shadow-sm sm:w-fit">
            <TabsTrigger value="queue" className={`${tabTriggerClass} w-full`}>
              <ListOrdered className="h-4 w-4" />
              Estado del proceso
              <span className={tabCountClass}>{filteredTrucks.length}</span>
            </TabsTrigger>
          </TabsList>
          </div>

          <TabsContent value="queue" className="mt-0">
            <ProcessTable
              rows={processRows}
              filter={stageFilter}
              onClearFilter={() => setStageFilter(null)}
              loading={loading}
            />
          </TabsContent>

          <TabsContent value="waiting" className="mt-0">
            <div className="space-y-3">
              {waitingTrucks.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No hay volquetas en espera</p>
                </div>
              ) : (
                waitingTrucks.map((truck, index) => (
                  <TruckQueueCard
                    key={truck.id}
                    position={index + 1}
                    truck={truck}
                    tolvaStock={tolvaStock}
                    onSetTolva={(t) => handleSetTolva(truck.id, t)}
                    onSetTolva2={(t) => handleSetTolva2(truck.id, t)}
                    onStartLoading={(m) => handleStartLoading(truck.id, m)}
                    onCancel={() => handleCancel(truck.id)}
                  />
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="dispatched" className="mt-0">
            <div className="space-y-3">
              {cargaTabTrucks.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No hay volquetas en carga</p>
                </div>
              ) : (
                cargaTabTrucks.map((truck, index) => (
                  <TruckQueueCard
                    key={truck.id}
                    position={index + 1}
                    truck={truck}
                    tolvaStock={tolvaStock}
                    onSetTolva={(t) => handleSetTolva(truck.id, t)}
                    onSetTolva2={(t) => handleSetTolva2(truck.id, t)}
                    onStartLoading={(m) => handleStartLoading(truck.id, m)}
                    onDispatch={() => handleDispatch(truck.id)}
                    onCancel={() => handleCancel(truck.id)}
                  />
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="encarpado" className="mt-0">
            <div className="space-y-3">
              {encarpadoTabTrucks.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <ShieldCheck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No hay volquetas para encarpar</p>
                </div>
              ) : (
                encarpadoTabTrucks.map((truck, index) => (
                  <TruckQueueCard
                    key={truck.id}
                    position={index + 1}
                    truck={truck}
                    onStartEncarpado={() => handleStartEncarpado(truck.id)}
                    onEncarpado={() => handleEncarpado(truck.id)}
                    onCancel={() => handleCancel(truck.id)}
                  />
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
        </div>

        <div className="w-full xl:w-[340px] xl:flex-shrink-0">
          <DaySummary
            dispatchedCount={dispatchedToday.length}
            dispatchedM3={dispatchedM3}
            avgWaitTime={avgWaitTime}
            inProcess={trucks.length - dispatchedToday.length}
            tolvaStock={tolvaStock}
          />
        </div>
        </div>
      </main>

      <footer className="mt-10 bg-accent text-accent-foreground">
        <div className="container mx-auto flex flex-col items-center justify-between gap-1 px-4 py-4 text-xs text-white/70 sm:flex-row">
          <span>© 2026 Arenera Hato Viejo</span>
          <span>Sistema de Despachos por Orden de Llegada</span>
        </div>
      </footer>
    </div>
  )
}
