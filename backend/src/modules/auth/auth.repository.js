import { query } from '../../config/db.js'

export async function findDefaultBranchId() {
  const { rows } = await query(
    'SELECT id FROM branches WHERE is_active = TRUE ORDER BY created_at ASC LIMIT 1'
  )
  return rows[0]?.id ?? null
}

export async function findUserByEmail(email) {
  const { rows } = await query(
    `SELECT id, branch_id, full_name, email, phone, password_hash, role, is_active
     FROM users
     WHERE email = $1
     LIMIT 1`,
    [email]
  )
  return rows[0] ?? null
}

export async function findUserById(id) {
  const { rows } = await query(
    `SELECT id, branch_id, full_name, email, phone, role, is_active, created_at
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [id]
  )
  return rows[0] ?? null
}

export async function createUser({ branchId, fullName, email, phone, passwordHash, role }) {
  const { rows } = await query(
    `INSERT INTO users (branch_id, full_name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, branch_id, full_name, email, phone, role, is_active, created_at`,
    [branchId, fullName, email, phone || null, passwordHash, role]
  )
  return rows[0]
}

export async function saveRefreshToken({ userId, tokenHash, expiresAt }) {
  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt]
  )
}

export async function findActiveRefreshToken(tokenHash) {
  const { rows } = await query(
    `SELECT id, user_id, expires_at, revoked_at
     FROM refresh_tokens
     WHERE token_hash = $1
     LIMIT 1`,
    [tokenHash]
  )
  return rows[0] ?? null
}

export async function revokeRefreshToken(tokenHash) {
  await query(
    `UPDATE refresh_tokens
     SET revoked_at = NOW()
     WHERE token_hash = $1 AND revoked_at IS NULL`,
    [tokenHash]
  )
}
