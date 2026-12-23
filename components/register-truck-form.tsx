"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Plus } from "lucide-react"
import { TOLVAS_CON_NIVEL, EMPRESA_COLORS, etiquetaTolva } from "@/lib/tolvas"

interface RegisterTruckFormProps {
  onRegister: (truck: {
    plateNumber: string
    driverName: string
    destination: string
    material: string
    cantidad_m3: number | null
    tolva: number | null
  }) => void
  tolvaStock?: Record<number, number>
}

export function RegisterTruckForm({ onRegister, tolvaStock }: RegisterTruckFormProps) {
  const [open, setOpen] = useState(false)
  const [plateNumber, setPlateNumber] = useState("")
  const [driverName, setDriverName] = useState("")
  const [destination, setDestination] = useState("")
  const [material, setMaterial] = useState("")
  const [cantidadM3, setCantidadM3] = useState("")
  const [tolva, setTolva] = useState<number | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!tolva) return
    onRegister({
      plateNumber: plateNumber.toUpperCase(),
      driverName,
      destination,
      material,
      cantidad_m3: cantidadM3 ? parseFloat(cantidadM3) : null,
      tolva,
    })
    setPlateNumber("")
    setDriverName("")
    setDestination("")
    setMaterial("")
    setCantidadM3("")
    setTolva(null)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
          <Plus className="h-4 w-4 mr-2" />
          Registrar Volqueta
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrar Nueva Volqueta</DialogTitle>
          <DialogDescription>
            Ingrese los datos de la volqueta para agregarla a la cola de despacho.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="plate">Placa</Label>
              <Input
                id="plate"
                placeholder="ABC-123"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                required
                className="uppercase"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="driver">Nombre del Conductor</Label>
              <Input
                id="driver"
                placeholder="Juan Pérez"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="destination">Destino</Label>
              <Input
                id="destination"
                placeholder="Obra Norte Km 5"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="cantidad_m3">Cantidad (m³)</Label>
              <Input
                id="cantidad_m3"
                type="number"
                min="0"
                step="0.1"
                placeholder="Ej: 8.5"
                value={cantidadM3}
                onChange={(e) => setCantidadM3(e.target.value)}
              />
            </div>

            {/* Selector de tolva */}
            <div className="grid gap-2">
              <Label>
                Tolva asignada <span className="text-destructive">*</span>
              </Label>
              <div className="border rounded-md p-3">
                {/* Cabecera de la tabla */}
                <div className="grid grid-cols-5 text-xs font-semibold text-muted-foreground mb-2 px-1">
                  <span>N° plano</span>
                  <span className="text-right">Volumen</span>
                  <span className="text-center">Material</span>
                  <span className="text-center">Estado</span>
                  <span className="text-center">Empresa</span>
                </div>
                <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
                  {TOLVAS_CON_NIVEL.map((t) => {
                    const existencia = tolvaStock?.[t.id]
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTolva(t.id)}
                        className={`w-full grid grid-cols-5 items-center text-sm px-2 py-1.5 rounded transition-colors text-left ${
                          tolva === t.id
                            ? "bg-amber-500 text-white font-semibold"
                            : "hover:bg-muted"
                        }`}
                      >
                        <span className="font-bold">{t.tipo === "tanque" ? etiquetaTolva(t.id)?.texto : `Tolva ${t.plano}`}</span>
                        <span className="text-right">{t.volumen} m³</span>
                        <span className="text-center">{t.material || "—"}</span>
                        <span className={`text-center ${existencia === 0 && tolva !== t.id ? "text-destructive" : ""}`}>
                          {existencia != null ? `${existencia} m³` : "—"}
                        </span>
                        <span className="text-center">
                          <span className={`inline-flex px-1.5 py-0.5 rounded text-xs font-semibold ring-1 ${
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
              {!tolva && (
                <p className="text-xs text-destructive">Seleccione una tolva para continuar</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!tolva}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              Registrar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
