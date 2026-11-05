import { Pool, PoolClient } from "pg"

const pool = new Pool({
  host:     process.env.PGHOST     || "34.174.97.159",
  port:     Number(process.env.PGPORT     || "5432"),
  database: process.env.PGDATABASE || "arenera",
  user:     process.env.PGUSER     || "arenera",
  password: process.env.PGPASSWORD || "P@ssw0rd",
  ssl: false,
  max: 5,
  idleTimeoutMillis: 20000,
  connectionTimeoutMillis: Number(process.env.PG_CONNECT_TIMEOUT_MS || "15000"),
})

pool.on("error", (err) => {
  console.error("pg pool error:", err.message)
})

export async function query(text: string, params?: unknown[]) {
  let client: PoolClient | null = null
  try {
    client = await pool.connect()
    const result = await client.query(text, params)
    return result
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException).code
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
