import { Pool, PoolClient } from "pg"

const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  ssl: false,
  max: 10,
  idleTimeoutMillis: 20000,
  connectionTimeoutMillis: 10000,
})

pool.on("error", (err) => {
  console.error("pg pool error:", err.message)
})

// Ejecuta una query con un reintento automático si la conexión estaba muerta
export async function query(text: string, params?: unknown[]) {
  let client: PoolClient | null = null
  try {
    client = await pool.connect()
    const result = await client.query(text, params)
    return result
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException).code
    // Si es timeout o conexión rota, reintenta una vez con cliente nuevo
    if (code === "ETIMEDOUT" || code === "ECONNRESET" || code === "57P01") {
      if (client) { client.release(true); client = null }
      client = await pool.connect()
      const result = await client.query(text, params)
      return result
    }
    throw err
  } finally {
    if (client) client.release()
  }
}

export default pool
