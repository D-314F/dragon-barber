-- ============================================================================
-- Dragon Barber - Migración 001: Esquema inicial (Sede única escalable)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Sedes
CREATE TABLE IF NOT EXISTS branches (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(120) NOT NULL,
  address     VARCHAR(255) NOT NULL DEFAULT '',
  phone       VARCHAR(30)  NOT NULL DEFAULT '',
  timezone    VARCHAR(64)  NOT NULL DEFAULT 'America/Bogota',
  is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. Usuarios (admin, barber, client)
CREATE TABLE IF NOT EXISTS users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id      UUID         NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  full_name      VARCHAR(120) NOT NULL,
  email          VARCHAR(160) NOT NULL UNIQUE,
  phone          VARCHAR(30),
  password_hash  TEXT         NOT NULL,
  role           VARCHAR(20)  NOT NULL CHECK (role IN ('admin', 'barber', 'client')),
  is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_branch_role ON users(branch_id, role);

-- 3. Turnos semanales por barbero (0 = Domingo ... 6 = Sábado)
CREATE TABLE IF NOT EXISTS barber_schedules (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id    UUID     NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  barber_id    UUID     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day_of_week  SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time   TIME     NOT NULL,
  end_time     TIME     NOT NULL,
  is_active    BOOLEAN  NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_barber_schedules_lookup
  ON barber_schedules(barber_id, day_of_week) WHERE is_active = TRUE;

-- 4. Bloqueos y descansos puntuales del barbero
CREATE TABLE IF NOT EXISTS barber_time_off (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id   UUID        NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  barber_id   UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_at    TIMESTAMPTZ NOT NULL,
  end_at      TIMESTAMPTZ NOT NULL,
  reason      VARCHAR(200) NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_at > start_at)
);

CREATE INDEX IF NOT EXISTS idx_barber_time_off_range
  ON barber_time_off(barber_id, start_at, end_at);

-- 5. Catálogo de servicios (precios en centavos INTEGER)
CREATE TABLE IF NOT EXISTS services (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id         UUID         NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  name              VARCHAR(120) NOT NULL,
  description       TEXT         NOT NULL DEFAULT '',
  duration_minutes  INTEGER      NOT NULL CHECK (duration_minutes > 0),
  price_cents       INTEGER      NOT NULL CHECK (price_cents >= 0),
  is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_services_branch_active
  ON services(branch_id, is_active);

-- 6. Citas (online y manuales)
CREATE TABLE IF NOT EXISTS appointments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id   UUID        NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  client_id   UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  barber_id   UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  service_id  UUID        NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  start_at    TIMESTAMPTZ NOT NULL,
  end_at      TIMESTAMPTZ NOT NULL,
  status      VARCHAR(20) NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show')),
  source      VARCHAR(20) NOT NULL DEFAULT 'online'
              CHECK (source IN ('online', 'manual')),
  notes       TEXT        NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_at > start_at)
);

CREATE INDEX IF NOT EXISTS idx_appointments_barber_range
  ON appointments(barber_id, start_at, end_at)
  WHERE status NOT IN ('cancelled', 'no_show');

CREATE INDEX IF NOT EXISTS idx_appointments_client
  ON appointments(client_id, start_at DESC);

-- 7. Cobros y caja
CREATE TABLE IF NOT EXISTS payments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id       UUID        NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  appointment_id  UUID        NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE RESTRICT,
  amount_cents    INTEGER     NOT NULL CHECK (amount_cents >= 0),
  method          VARCHAR(20) NOT NULL CHECK (method IN ('cash', 'card', 'transfer')),
  recorded_by     UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  paid_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_branch_paid_at
  ON payments(branch_id, paid_at DESC);

-- 8. Refresh tokens para sesiones revocables
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT        NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user
  ON refresh_tokens(user_id) WHERE revoked_at IS NULL;
