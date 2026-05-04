import { Pool, PoolClient } from "pg"

const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  // SSL flexible: intenta con SSL pero acepta certificados self-signed
  ssl: process.env.PGHOST !== "localhost"
    ? { rejectUnauthorized: false }
    : false,
  max: 5,
  idleTimeoutMillis: 20000,
  connectionTimeoutMillis: 15000,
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
