/**
 * Sincronización con Elasticsearch (índice de portería).
 *
 * La base de datos es la fuente de verdad: si Elastic falla, se registra el
 * error en el log y el despacho sigue funcionando. El id del documento en
 * Elastic es el mismo id de la fila en `visitantes`.
 *
 * Variables de entorno:
 *   ELASTIC_URL      https://<deployment>.es.<region>.gcp.elastic-cloud.com
 *   ELASTIC_API_KEY  API key codificada (la que va en "Authorization: ApiKey ...")
 *   ELASTIC_INDEX    opcional, por defecto "porteria_ahv"
 */

const ELASTIC_URL = process.env.ELASTIC_URL?.replace(/\/+$/, "")
const ELASTIC_API_KEY = process.env.ELASTIC_API_KEY
const ELASTIC_INDEX = process.env.ELASTIC_INDEX || "porteria_ahv"
const TIMEOUT_MS = 8000

function configurado() {
  if (!ELASTIC_URL || !ELASTIC_API_KEY) {
    console.warn("Elastic: falta ELASTIC_URL o ELASTIC_API_KEY; no se sincroniza")
    return false
  }
  return true
}

async function llamar(method: string, path: string, body: unknown) {
  const res = await fetch(`${ELASTIC_URL}/${ELASTIC_INDEX}/${path}`, {
    method,
    headers: {
      Authorization: `ApiKey ${ELASTIC_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok) {
    const detalle = await res.text().catch(() => "")
    throw new Error(`HTTP ${res.status}: ${detalle.slice(0, 300)}`)
  }
}

/**
 * Actualiza solo los campos indicados del documento existente.
 * No crea el documento si no existe (lo crea el formulario de portería).
 */
export async function actualizarEnElastic(id: string | number, campos: Record<string, unknown>) {
  if (!configurado()) return
  try {
    await llamar("POST", `_update/${encodeURIComponent(String(id))}?retry_on_conflict=3`, { doc: campos })
  } catch (err) {
    console.error(`Elastic: no se pudo actualizar el documento ${id}:`, (err as Error).message)
  }
}

/** Crea o reemplaza el documento completo (volquetas registradas desde despacho). */
export async function indexarEnElastic(id: string | number, documento: Record<string, unknown>) {
  if (!configurado()) return
  try {
    await llamar("PUT", `_doc/${encodeURIComponent(String(id))}`, documento)
  } catch (err) {
    console.error(`Elastic: no se pudo indexar el documento ${id}:`, (err as Error).message)
  }
}
