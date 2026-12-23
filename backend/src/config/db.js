import pg from 'pg'
import { env } from './env.js'

const { Pool } = pg

const requiresSsl =
  env.DATABASE_URL.includes('sslmode=require') || env.NODE_ENV === 'production'

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: requiresSsl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
})

pool.on('error', (err) => {
  console.error('Error inesperado en el pool de PostgreSQL:', err)
})

/**
 * Ejecuta una consulta SQL parametrizada contra el pool.
 */
export async function query(text, params = []) {
  return pool.query(text, params)
}

/**
 * Ejecuta un bloque de operaciones dentro de una transacción ACID.
 */
export async function withTransaction(callback) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await callback(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
