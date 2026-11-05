"use client"

import { useEffect, useState } from "react"
import { CalendarDays, Clock } from "lucide-react"

function useNow() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])
  return now
}

export function DispatchHeader() {
  const now = useNow()
  const fecha = now?.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
  const hora = now?.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit", hour12: true })

  return (
    <header className="bg-accent text-accent-foreground shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between gap-4 sm:h-20">
          <div className="flex min-w-0 items-center gap-4">
            {/* El PNG trae mucho margen; se recorta al área del logo */}
            <div className="h-12 w-[125px] flex-shrink-0 overflow-hidden sm:h-14 sm:w-[146px]">
              <img
                src="/logo-hato-viejo.png"
                alt="Arenera Hato Viejo"
                className="h-full w-full object-cover object-center"
              />
            </div>
            <div className="hidden h-10 w-px bg-white/20 sm:block" />
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-base font-semibold leading-tight tracking-tight">
                Control de Despachos
              </p>
              <p className="truncate text-xs uppercase tracking-[0.12em] text-white/60">
                Arenera Hato Viejo · Por orden de llegada
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-sm sm:gap-5">
            {fecha && (
              <div className="hidden items-center gap-2 text-white/75 md:flex">
                <CalendarDays className="h-4 w-4" />
                <span className="capitalize">{fecha}</span>
              </div>
            )}
            {hora && (
              <div className="flex items-center gap-2 rounded-md bg-white/10 px-3 py-1.5 font-medium tabular-nums ring-1 ring-white/15">
                <Clock className="h-4 w-4 text-primary" />
                <span>{hora}</span>
              </div>
            )}
            <div className="hidden items-center gap-2 text-xs text-white/75 lg:flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-secondary" />
              </span>
              En línea
            </div>
          </div>
        </div>
      </div>
      <div className="h-1 bg-primary" />
    </header>
  )
}
