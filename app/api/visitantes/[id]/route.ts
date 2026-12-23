import { NextResponse } from "next/server"
import { query } from "@/lib/db"
import { esTolvaAsignable } from "@/lib/tolvas"
import { descontarExistencia } from "@/lib/existencias"
import { actualizarEnElastic } from "@/lib/elastic"
import { ahoraColombia } from "@/lib/hora-colombia"
import { aDestino, usaTolva } from "@/lib/destinos"
import { COLUMNAS_DESPACHO, HORAS_MATERIAL, estadoProceso, filaACamion, tieneMaterial2 } from "@/lib/visitante"

const error = (mensaje: string, status = 400) => NextResponse.json({ error: mensaje }, { status })

async function leerFila(id: string) {
  const res = await query(`SELECT ${COLUMNAS_DESPACHO} FROM visitantes WHERE id = $1`, [id])
  return res.rows[0] as Record<string, unknown> | undefined
}

/**
 * Guarda la hora de una etapa ("HH:MM", hora de Colombia) solo si el campo
 * está vacío, y la refleja en Elastic (allí el campo es fecha completa).
 * Devuelve false si ya estaba marcada (por ejemplo, un doble clic).
 */
async function marcarEtapa(id: string, campo: string) {
  const ahora = ahoraColombia()
  const res = await query(
    `UPDATE visitantes SET ${campo} = $1
     WHERE id = $2 AND (${campo} IS NULL OR ${campo} = '')
     RETURNING id`,
    [ahora.hhmm, id]
  )
  if (res.rowCount === 0) return false
  await actualizarEnElastic(id, { [campo]: ahora.iso })
  return true
}

/** Responde con la volqueta actualizada para que la pantalla la refresque. */
async function responderConCamion(id: string) {
  const fila = await leerFila(id)
  return NextResponse.json({ truck: fila ? filaACamion(fila) : null })
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { action, tolva } = body

    const fila = await leerFila(id)
    if (!fila) return error("Volqueta no encontrada", 404)
    const estado = estadoProceso(fila)
    const destino = aDestino(fila.destino)
    const conTolva = usaTolva(destino)

    // Cancelar turno: sale del despacho pero el registro se conserva en la base
    if (action === "cancel") {
      if (estado.status === "encarpado") {
        return error("La volqueta ya fue despachada; no se puede cancelar el turno")
      }
      await marcarEtapa(id, "hora_cancelacion")
      return NextResponse.json({ id, status: "cancelled" })
    }

    if (fila.hora_cancelacion) return error("El turno de esta volqueta fue cancelado")

    if ((action === "set_tolva" || action === "set_tolva2") && !conTolva) {
      return error(`Las volquetas que van para ${destino} no llevan tolva`)
    }

    // Tolva del material 1
    if (action === "set_tolva") {
      if (!esTolvaAsignable(tolva)) return error("Tolva no válida")
      await query(`UPDATE visitantes SET tolva = $1 WHERE id = $2`, [tolva, id])
      await actualizarEnElastic(id, { tolva })
      return responderConCamion(id)
    }

    // Tolva del material 2
    if (action === "set_tolva2") {
      if (!tieneMaterial2(fila)) return error("Esta volqueta no tiene un segundo material")
      if (!esTolvaAsignable(tolva)) return error("Tolva no válida")
      await query(`UPDATE visitantes SET tolva2 = $1 WHERE id = $2`, [tolva, id])
      await actualizarEnElastic(id, { tolva2: tolva })
      return responderConCamion(id)
    }

    // Iniciar carga de un material. En espera, con 2 materiales, el operador
    // elige cuál carga primero (body.material); luego sigue el que falte.
    if (action === "start_loading") {
      let material: 1 | 2
      if (estado.status === "waiting") {
        material = body.material === 2 ? 2 : 1
        if (material === 2 && estado.totalCargas === 1) return error("Esta volqueta no tiene un segundo material")
      } else if (estado.status === "loading" && estado.materialSiguiente) {
        material = estado.materialSiguiente
      } else {
        return error("No hay una carga pendiente por iniciar")
      }

      // Trituradora y Tanques: no cargan de una tolva, así que no se descuenta nada
      if (!conTolva) {
        if (!(await marcarEtapa(id, HORAS_MATERIAL[material].entrada))) {
          return error("La carga ya fue iniciada", 409)
        }
        return responderConCamion(id)
      }

      const tolvaRaw = material === 2 ? fila.tolva2 : fila.tolva
      const cantidadRaw = material === 2 ? fila.cantidad_m3_2 : fila.cantidad_m3
      const nombre = String((material === 2 ? fila.tipo_material2 : fila.tipo_material) ?? "")

      const tolvaCarga = tolvaRaw != null ? Number(tolvaRaw) : null
      if (!esTolvaAsignable(tolvaCarga)) {
        return error(
          estado.totalCargas === 2
            ? `Debe seleccionar la tolva de ${nombre || `el material ${material}`} antes de iniciar la carga`
            : "Debe seleccionar una tolva antes de iniciar la carga"
        )
      }

      // Marca primero (solo si estaba vacío) para que un doble clic no descuente dos veces
      if (!(await marcarEtapa(id, HORAS_MATERIAL[material].entrada))) {
        return error("La carga ya fue iniciada", 409)
      }

      const cantidad = cantidadRaw != null ? Number(cantidadRaw) : 0
      if (cantidad > 0) await descontarExistencia(tolvaCarga, cantidad)
      return responderConCamion(id)
    }

    // Finalizar la carga del material que está en curso
    if (action === "dispatch") {
      if (!estado.materialEnCurso) return error("No hay una carga en curso")
      if (!(await marcarEtapa(id, HORAS_MATERIAL[estado.materialEnCurso].salida))) {
        return error("La carga ya fue finalizada", 409)
      }
      return responderConCamion(id)
    }

    // Iniciar encarpado: solo con todas las cargas terminadas
    if (action === "start_encarpado") {
      if (estado.status !== "dispatched") {
        return error(
          estado.totalCargas === 2 && estado.status === "loading"
            ? "Debe completar las 2 cargas antes de iniciar el encarpado"
            : "La volqueta no está lista para encarpar"
        )
      }
      await marcarEtapa(id, "hora_inicio_encarpado")
      return responderConCamion(id)
    }

    // Finalizar encarpado: la volqueta queda despachada
    if (action === "encarpado") {
      if (estado.status !== "encarpando") return error("El encarpado no se ha iniciado")
      await marcarEtapa(id, "hora_encarpado")
      return responderConCamion(id)
    }

    return error("Acción no válida")
  } catch (err) {
    console.error("PATCH /api/visitantes/[id] error:", err)
    return error("Error al actualizar", 500)
  }
}
