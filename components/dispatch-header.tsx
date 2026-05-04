"use client"

import { Clock, Truck } from "lucide-react"

export function DispatchHeader() {
  return (
    <header className="bg-accent text-accent-foreground">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img
              src="/logo-hato-viejo.png"
              alt="Arenera Hato Viejo Logo"
              className="h-32 w-auto drop-shadow-md"
            />
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4" />
              <span className="font-medium">Sistema de Despachos</span>
            </div>
            <div className="flex items-center gap-2 bg-primary text-primary-foreground px-3 py-1.5 rounded-md">
              <Truck className="h-4 w-4" />
              <span className="font-semibold">Por Orden de Llegada</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
