"use client"

import { useState, useEffect, useCallback } from "react"
import { DispatchHeader } from "@/components/dispatch-header"
import { DispatchStats } from "@/components/dispatch-stats"
import { TruckQueueCard, TruckStatus } from "@/components/truck-queue-card"
import { RegisterTruckForm } from "@/components/register-truck-form"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Search, ListOrdered, Clock, CheckCircle2, ShieldCheck } from "lucide-react"
import { toast } from "sonner"

interface Truck {
  id: string
  plateNumber: string
  driverName: string
  arrivalTime: string
  destination: string
  material: string
  cantidad_m3: number | null
  tolva: number | null
  alto: number | null
  ancho: number | null
  largo: number | null
  muerto: number | null
  capacidad: number | null
  status: TruckStatus
}

export default function DispatchPage() {
  const [trucks, setTrucks] = useState<Truck[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [avgWaitTime, setAvgWaitTime] = useState("-- min")
  const [tolvaStock, setTolvaStock] = useState<Record<number, number>>({})

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/visitantes/stats")
      if (!res.ok) return
      const data = await res.json()
      setAvgWaitTime(data.avgWaitTime)
    } catch {
      // mantiene el valor anterior si falla
    }
  }, [])

  const fetchTolvaStock = useCallback(async () => {
    try {
      const res = await fetch("/api/tolvas")
      if (!res.ok) return
      const data = await res.json()
      setTolvaStock(data.existencias ?? {})
    } catch {
      // mantiene el valor anterior si falla
    }
  }, [])

  const fetchTrucks = useCallback(async () => {
    try {
      const res = await fetch("/api/visitantes")
      if (!res.ok) throw new Error("Error al cargar")
      const data: Truck[] = await res.json()
      setTrucks(data)
    } catch (err) {
      console.error("Error cargando volquetas:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTrucks()
    fetchStats()
    fetchTolvaStock()
    const interval = setInterval(() => {
      fetchTrucks()
      fetchStats()
      fetchTolvaStock()
    }, 30000)
    return () => clearInterval(interval)
  }, [fetchTrucks, fetchStats, fetchTolvaStock])

  const handleRegister = async (newTruck: Omit<Truck, "id" | "arrivalTime" | "status">) => {
    try {
      const res = await fetch("/api/visitantes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTruck),
      })
      if (!res.ok) throw new Error("Error al registrar")
      const created: Truck = await res.json()
      setTrucks(prev => [...prev, created])
    } catch (err) {
      console.error("Error registrando volqueta:", err)
    }
  }

  const handleSetTolva = async (id: string, tolva: number) => {
    try {
      const res = await fetch(`/api/visitantes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_tolva", tolva }),
      })
      if (!res.ok) throw new Error("Error al asignar tolva")
      setTrucks(prev =>
        prev.map(t => (t.id === id ? { ...t, tolva } : t))
      )
    } catch (err) {
      console.error("Error asignando tolva:", err)
    }
  }

  const handleStartLoading = async (id: string) => {
    try {
      const res = await fetch(`/api/visitantes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start_loading" }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        toast.error(data?.error ?? "Error al iniciar carga")
        return
      }
      setTrucks(prev =>
        prev.map(t => (t.id === id ? { ...t, status: "loading" as TruckStatus } : t))
      )
      // Refleja el descuento de existencia hecho en el servidor
      fetchTolvaStock()
    } catch (err) {
      console.error("Error actualizando estado:", err)
      toast.error("Error al iniciar carga")
    }
  }

  const handleDispatch = async (id: string) => {
    try {
      const res = await fetch(`/api/visitantes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dispatch" }),
      })
      if (!res.ok) throw new Error("Error al despachar")
      setTrucks(prev =>
        prev.map(t => (t.id === id ? { ...t, status: "dispatched" as TruckStatus } : t))
      )
      // Recalcula el promedio al despachar
      fetchStats()
    } catch (err) {
      console.error("Error despachando volqueta:", err)
    }
  }

  const handleStartEncarpado = async (id: string) => {
    try {
      const res = await fetch(`/api/visitantes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start_encarpado" }),
      })
      if (!res.ok) throw new Error("Error al iniciar encarpado")
      setTrucks(prev =>
        prev.map(t => (t.id === id ? { ...t, status: "encarpando" as TruckStatus } : t))
      )
    } catch (err) {
      console.error("Error iniciando encarpado:", err)
    }
  }

  const handleEncarpado = async (id: string) => {
    try {
      const res = await fetch(`/api/visitantes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "encarpado" }),
      })
      if (!res.ok) throw new Error("Error al marcar encarpado")
      setTrucks(prev =>
        prev.map(t => (t.id === id ? { ...t, status: "encarpado" as TruckStatus } : t))
      )
    } catch (err) {
      console.error("Error marcando encarpado:", err)
    }
  }

  const filteredTrucks = trucks.filter(truck =>
    truck.plateNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    truck.driverName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const waitingTrucks = filteredTrucks.filter(t => t.status === "waiting")
  const loadingTrucks = filteredTrucks.filter(t => t.status === "loading")
  const dispatchedTrucks = filteredTrucks.filter(t => t.status === "dispatched")
  const encarpandoTrucks = filteredTrucks.filter(t => t.status === "encarpando")
  const encarpadoTrucks = filteredTrucks.filter(t => t.status === "encarpado")
  const activeTrucks = [...loadingTrucks, ...waitingTrucks]
  const encarpadoTabTrucks = [...encarpandoTrucks, ...encarpadoTrucks]

  const stats = {
    totalWaiting: trucks.filter(t => t.status === "waiting").length,
    totalLoading: trucks.filter(t => t.status === "loading").length,
    totalDispatched: trucks.filter(t => t.status === "dispatched").length,
    avgWaitTime,
  }

  return (
    <div className="min-h-screen bg-background">
      <DispatchHeader />

      <main className="container mx-auto px-4 py-6">
        <section className="mb-6">
          <DispatchStats {...stats} />
        </section>

        <div className="flex flex-col sm:flex-row gap-4 mb-6 items-start sm:items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por placa o conductor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <RegisterTruckForm onRegister={handleRegister} tolvaStock={tolvaStock} />
        </div>

        <Tabs defaultValue="queue" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="queue" className="flex items-center gap-2">
              <ListOrdered className="h-4 w-4" />
              Cola Activa
              <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-primary/10 text-primary">
                {activeTrucks.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="waiting" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              En Espera
              <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-accent/10 text-accent">
                {waitingTrucks.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="dispatched" className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Despachados
              <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-secondary/10 text-secondary">
                {dispatchedTrucks.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="encarpado" className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              Encarpado
              <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-emerald-600/10 text-emerald-600">
                {encarpadoTabTrucks.length}
              </span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="queue" className="mt-0">
            <div className="space-y-3">
              {loading ? (
                <div className="text-center py-12 text-muted-foreground">
                  <p className="text-sm">Cargando volquetas...</p>
                </div>
              ) : activeTrucks.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <ListOrdered className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No hay volquetas en cola</p>
                  <p className="text-sm">Registre una nueva volqueta para comenzar</p>
                </div>
              ) : (
                activeTrucks.map((truck, index) => (
                  <TruckQueueCard
                    key={truck.id}
                    position={index + 1}
                    plateNumber={truck.plateNumber}
                    driverName={truck.driverName}
                    arrivalTime={truck.arrivalTime}
                    destination={truck.destination}
                    material={truck.material}
                    cantidad_m3={truck.cantidad_m3}
                    tolva={truck.tolva}
                    alto={truck.alto}
                    ancho={truck.ancho}
                    largo={truck.largo}
                    muerto={truck.muerto}
                    capacidad={truck.capacidad}
                    status={truck.status}
                    tolvaStock={tolvaStock}
                    onSetTolva={(t) => handleSetTolva(truck.id, t)}
                    onStartLoading={() => handleStartLoading(truck.id)}
                    onDispatch={() => handleDispatch(truck.id)}
                  />
                ))
              )}
            </div>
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
                    plateNumber={truck.plateNumber}
                    driverName={truck.driverName}
                    arrivalTime={truck.arrivalTime}
                    destination={truck.destination}
                    material={truck.material}
                    cantidad_m3={truck.cantidad_m3}
                    tolva={truck.tolva}
                    alto={truck.alto}
                    ancho={truck.ancho}
                    largo={truck.largo}
                    muerto={truck.muerto}
                    capacidad={truck.capacidad}
                    status={truck.status}
                    tolvaStock={tolvaStock}
                    onSetTolva={(t) => handleSetTolva(truck.id, t)}
                    onStartLoading={() => handleStartLoading(truck.id)}
                    onDispatch={() => handleDispatch(truck.id)}
                  />
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="dispatched" className="mt-0">
            <div className="space-y-3">
              {dispatchedTrucks.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No hay volquetas despachadas hoy</p>
                </div>
              ) : (
                dispatchedTrucks.map((truck, index) => (
                  <TruckQueueCard
                    key={truck.id}
                    position={index + 1}
                    plateNumber={truck.plateNumber}
                    driverName={truck.driverName}
                    arrivalTime={truck.arrivalTime}
                    destination={truck.destination}
                    material={truck.material}
                    cantidad_m3={truck.cantidad_m3}
                    tolva={truck.tolva}
                    alto={truck.alto}
                    ancho={truck.ancho}
                    largo={truck.largo}
                    muerto={truck.muerto}
                    capacidad={truck.capacidad}
                    status={truck.status}
                    onStartEncarpado={() => handleStartEncarpado(truck.id)}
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
                  <p className="text-lg font-medium">No hay volquetas encarpadas hoy</p>
                </div>
              ) : (
                encarpadoTabTrucks.map((truck, index) => (
                  <TruckQueueCard
                    key={truck.id}
                    position={index + 1}
                    plateNumber={truck.plateNumber}
                    driverName={truck.driverName}
                    arrivalTime={truck.arrivalTime}
                    destination={truck.destination}
                    material={truck.material}
                    cantidad_m3={truck.cantidad_m3}
                    tolva={truck.tolva}
                    alto={truck.alto}
                    ancho={truck.ancho}
                    largo={truck.largo}
                    muerto={truck.muerto}
                    capacidad={truck.capacidad}
                    status={truck.status}
                    onEncarpado={() => handleEncarpado(truck.id)}
                  />
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>

      <footer className="border-t border-border bg-card mt-8">
        <div className="container mx-auto px-4 py-4 text-center text-sm text-muted-foreground">
          © 2026 Arenera Hato Viejo. Sistema de Despachos por Orden de Llegada.
        </div>
      </footer>
    </div>
  )
}
