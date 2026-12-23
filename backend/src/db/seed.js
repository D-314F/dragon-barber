import bcrypt from 'bcryptjs'
import { pool, withTransaction } from '../config/db.js'

async function runSeed() {
  await withTransaction(async (client) => {
    // 1. Sede por defecto
    const existingBranch = await client.query(
      'SELECT id FROM branches ORDER BY created_at ASC LIMIT 1'
    )

    let branchId
    if (existingBranch.rows.length > 0) {
      branchId = existingBranch.rows[0].id
      console.log('⏭️  Sede principal ya existe.')
    } else {
      const insertedBranch = await client.query(
        `INSERT INTO branches (name, address, phone, timezone)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        ['Dragon Barber - Sede Principal', 'Dirección principal', '+57 300 000 0000', 'America/Bogota']
      )
      branchId = insertedBranch.rows[0].id
      console.log('✅ Sede principal creada.')
    }

    // 2. Usuario administrador inicial (solo entorno de desarrollo)
    const adminEmail = 'admin@dragonbarber.com'
    const existingAdmin = await client.query('SELECT id FROM users WHERE email = $1', [adminEmail])

    if (existingAdmin.rows.length === 0) {
      const passwordHash = await bcrypt.hash('Admin1234!', 10)
      await client.query(
        `INSERT INTO users (branch_id, full_name, email, phone, password_hash, role)
         VALUES ($1, $2, $3, $4, $5, 'admin')`,
        [branchId, 'Administrador Dragon Barber', adminEmail, '+57 300 000 0001', passwordHash]
      )
      console.log('✅ Admin inicial creado (admin@dragonbarber.com / Admin1234!).')
    } else {
      console.log('⏭️  Admin inicial ya existe.')
    }

    // 3. Servicios iniciales de ejemplo
    const existingServices = await client.query(
      'SELECT COUNT(*)::int AS total FROM services WHERE branch_id = $1',
      [branchId]
    )

    if (existingServices.rows[0].total === 0) {
      const defaultServices = [
        ['Corte Clásico', 'Corte tradicional con acabado a navaja y lavado.', 30, 2500000],
        ['Perfilado de Barba', 'Diseño, rebaje y toalla caliente con aceites.', 25, 1800000],
        ['Combo Dragón (Corte + Barba)', 'Servicio completo de cabello y barba.', 55, 3800000],
      ]

      for (const [name, description, durationMinutes, priceCents] of defaultServices) {
        await client.query(
          `INSERT INTO services (branch_id, name, description, duration_minutes, price_cents)
           VALUES ($1, $2, $3, $4, $5)`,
          [branchId, name, description, durationMinutes, priceCents]
        )
      }
      console.log('✅ Servicios iniciales creados.')
    } else {
      console.log('⏭️  Servicios iniciales ya existen.')
    }
  })

  console.log('Seed completado.')
}

runSeed()
  .catch((error) => {
    console.error('❌ Error ejecutando seed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await pool.end()
  })
