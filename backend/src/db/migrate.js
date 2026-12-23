import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pool, withTransaction } from '../config/db.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const MIGRATIONS_DIR = path.join(__dirname, 'migrations')

async function runMigrations() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename    VARCHAR(255) PRIMARY KEY,
      applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `)

  const { rows: appliedRows } = await pool.query('SELECT filename FROM schema_migrations')
  const applied = new Set(appliedRows.map((row) => row.filename))

  const entries = await fs.readdir(MIGRATIONS_DIR)
  const sqlFiles = entries.filter((name) => name.endsWith('.sql')).sort()

  if (sqlFiles.length === 0) {
    console.log('No se encontraron archivos de migración.')
    return
  }

  let executedCount = 0

  for (const filename of sqlFiles) {
    if (applied.has(filename)) {
      console.log(`⏭️  Ya aplicada: ${filename}`)
      continue
    }

    const sql = await fs.readFile(path.join(MIGRATIONS_DIR, filename), 'utf8')
    await withTransaction(async (client) => {
      await client.query(sql)
      await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [filename])
    })

    executedCount += 1
    console.log(`✅ Migración aplicada: ${filename}`)
  }

  console.log(`Migraciones finalizadas (${executedCount} nuevas).`)
}

runMigrations()
  .catch((error) => {
    console.error('❌ Error ejecutando migraciones:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await pool.end()
  })
