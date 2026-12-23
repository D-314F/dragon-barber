-- ============================================================================
-- Dragon Barber - Migración 002: Protección anti-doble reserva a nivel de BD
-- Garantiza que un mismo barbero nunca tenga dos citas activas solapadas,
-- incluso ante peticiones simultáneas en el mismo milisegundo.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'appointments_no_barber_overlap'
  ) THEN
    ALTER TABLE appointments
      ADD CONSTRAINT appointments_no_barber_overlap
      EXCLUDE USING gist (
        barber_id WITH =,
        tstzrange(start_at, end_at, '[)') WITH &&
      )
      WHERE (status NOT IN ('cancelled', 'no_show'));
  END IF;
END $$;
