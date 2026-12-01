-- =============================================================================
-- Horas+ — migración inicial: extensiones, enums, tablas, índices, triggers
-- Zona horaria de aplicación: America/Argentina/Tucuman (UTC-3 fijo, sin DST).
-- Los timestamptz se almacenan en UTC; work_date / payment_date / effective_from
-- son fechas civiles locales del usuario.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------

CREATE TYPE public.user_role AS ENUM ('USER', 'ADMIN');
CREATE TYPE public.payment_status AS ENUM ('ACTIVE', 'REVERSED');
CREATE TYPE public.theme_preference AS ENUM ('light', 'dark', 'system');

-- -----------------------------------------------------------------------------
-- Helper: updated_at
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  username citext NOT NULL,
  full_name text NOT NULL,
  role public.user_role NOT NULL DEFAULT 'USER',
  is_active boolean NOT NULL DEFAULT true,
  must_change_password boolean NOT NULL DEFAULT true,
  onboarding_completed boolean NOT NULL DEFAULT false,
  theme_preference public.theme_preference NOT NULL DEFAULT 'system',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_username_length CHECK (
    char_length(username::text) BETWEEN 3 AND 32
  ),
  CONSTRAINT profiles_username_format CHECK (
    username::text ~ '^[a-z0-9._-]+$'
  ),
  CONSTRAINT profiles_full_name_not_blank CHECK (
    char_length(trim(full_name)) > 0
    AND char_length(full_name) <= 200
  )
);

CREATE UNIQUE INDEX profiles_username_uidx ON public.profiles (username);
CREATE INDEX profiles_role_idx ON public.profiles (role);

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- hourly_rates (historial inmutable por effective_from)
-- -----------------------------------------------------------------------------

CREATE TABLE public.hourly_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  amount_cents integer NOT NULL,
  effective_from date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT hourly_rates_amount_positive CHECK (
    amount_cents > 0 AND amount_cents <= 100000000
  ),
  CONSTRAINT hourly_rates_user_effective_unique UNIQUE (user_id, effective_from)
);

CREATE INDEX hourly_rates_user_id_idx ON public.hourly_rates (user_id);
CREATE INDEX hourly_rates_user_effective_from_idx
  ON public.hourly_rates (user_id, effective_from DESC);

-- -----------------------------------------------------------------------------
-- overtime_entries
-- -----------------------------------------------------------------------------

CREATE TABLE public.overtime_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  work_date date NOT NULL,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  duration_minutes integer NOT NULL,
  reason text NOT NULL,
  hourly_rate_id uuid REFERENCES public.hourly_rates (id) ON DELETE SET NULL,
  hourly_rate_snapshot_cents integer NOT NULL,
  amount_cents integer NOT NULL,
  idempotency_key uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT overtime_entries_end_after_start CHECK (end_at > start_at),
  CONSTRAINT overtime_entries_duration_range CHECK (
    duration_minutes > 0 AND duration_minutes < 1440
  ),
  CONSTRAINT overtime_entries_reason_valid CHECK (
    char_length(trim(reason)) > 0 AND char_length(reason) <= 500
  ),
  CONSTRAINT overtime_entries_rate_snapshot_positive CHECK (
    hourly_rate_snapshot_cents > 0
  ),
  CONSTRAINT overtime_entries_amount_nonneg CHECK (amount_cents >= 0),
  -- Composite unique needed for payment_entries FK (same user)
  CONSTRAINT overtime_entries_id_user_unique UNIQUE (id, user_id)
);

CREATE UNIQUE INDEX overtime_entries_user_idempotency_uidx
  ON public.overtime_entries (user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX overtime_entries_user_id_idx ON public.overtime_entries (user_id);
CREATE INDEX overtime_entries_work_date_idx ON public.overtime_entries (work_date);
CREATE INDEX overtime_entries_user_work_date_idx
  ON public.overtime_entries (user_id, work_date DESC);
CREATE INDEX overtime_entries_user_deleted_idx
  ON public.overtime_entries (user_id, deleted_at);

-- Sin solapamientos de intervalos activos (privacidad laboral por usuario).
ALTER TABLE public.overtime_entries
  ADD CONSTRAINT overtime_entries_no_overlap
  EXCLUDE USING gist (
    user_id WITH =,
    tstzrange(start_at, end_at, '[)') WITH &&
  )
  WHERE (deleted_at IS NULL);

CREATE TRIGGER overtime_entries_set_updated_at
  BEFORE UPDATE ON public.overtime_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- payments
-- -----------------------------------------------------------------------------

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  payment_date date NOT NULL,
  total_amount_cents integer NOT NULL,
  total_duration_minutes integer NOT NULL,
  notes text,
  status public.payment_status NOT NULL DEFAULT 'ACTIVE',
  idempotency_key uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  reversed_at timestamptz,
  reversal_reason text,
  CONSTRAINT payments_total_amount_nonneg CHECK (total_amount_cents >= 0),
  CONSTRAINT payments_total_duration_positive CHECK (total_duration_minutes > 0),
  CONSTRAINT payments_notes_length CHECK (
    notes IS NULL OR char_length(notes) <= 1000
  ),
  CONSTRAINT payments_reversal_consistency CHECK (
    (
      status = 'ACTIVE'
      AND reversed_at IS NULL
      AND reversal_reason IS NULL
    )
    OR (
      status = 'REVERSED'
      AND reversed_at IS NOT NULL
      AND reversal_reason IS NOT NULL
      AND char_length(trim(reversal_reason)) > 0
    )
  ),
  CONSTRAINT payments_id_user_unique UNIQUE (id, user_id)
);

CREATE UNIQUE INDEX payments_user_idempotency_uidx
  ON public.payments (user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX payments_user_id_idx ON public.payments (user_id);
CREATE INDEX payments_user_payment_date_idx
  ON public.payments (user_id, payment_date DESC);
CREATE INDEX payments_status_idx ON public.payments (status);

-- -----------------------------------------------------------------------------
-- payment_entries (asociación pago ↔ hora extra; same-user via composite FKs)
-- -----------------------------------------------------------------------------

CREATE TABLE public.payment_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  payment_id uuid NOT NULL,
  overtime_entry_id uuid NOT NULL,
  amount_snapshot_cents integer NOT NULL,
  duration_snapshot_minutes integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  released_at timestamptz,
  CONSTRAINT payment_entries_amount_nonneg CHECK (amount_snapshot_cents >= 0),
  CONSTRAINT payment_entries_duration_positive CHECK (
    duration_snapshot_minutes > 0
  ),
  CONSTRAINT payment_entries_payment_user_fk
    FOREIGN KEY (payment_id, user_id)
    REFERENCES public.payments (id, user_id)
    ON DELETE CASCADE,
  CONSTRAINT payment_entries_overtime_user_fk
    FOREIGN KEY (overtime_entry_id, user_id)
    REFERENCES public.overtime_entries (id, user_id)
    ON DELETE RESTRICT
);

-- Una sola asociación activa por overtime_entry
CREATE UNIQUE INDEX payment_entries_one_active_per_overtime_uidx
  ON public.payment_entries (overtime_entry_id)
  WHERE released_at IS NULL;

CREATE INDEX payment_entries_user_id_idx ON public.payment_entries (user_id);
CREATE INDEX payment_entries_payment_id_idx ON public.payment_entries (payment_id);
CREATE INDEX payment_entries_overtime_entry_id_idx
  ON public.payment_entries (overtime_entry_id);

-- -----------------------------------------------------------------------------
-- personal_audit_logs (solo dueño; sin bypass admin sobre datos laborales)
-- -----------------------------------------------------------------------------

CREATE TABLE public.personal_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT personal_audit_logs_action_not_blank CHECK (
    char_length(trim(action)) > 0 AND char_length(action) <= 100
  ),
  CONSTRAINT personal_audit_logs_entity_type_not_blank CHECK (
    char_length(trim(entity_type)) > 0 AND char_length(entity_type) <= 100
  )
);

CREATE INDEX personal_audit_logs_user_id_idx
  ON public.personal_audit_logs (user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- admin_audit_logs (acciones administrativas; no datos de horas/pagos ajenos)
-- -----------------------------------------------------------------------------

CREATE TABLE public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  target_user_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  action text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT admin_audit_logs_action_not_blank CHECK (
    char_length(trim(action)) > 0 AND char_length(action) <= 100
  )
);

CREATE INDEX admin_audit_logs_actor_idx
  ON public.admin_audit_logs (actor_user_id, created_at DESC);
CREATE INDEX admin_audit_logs_target_idx
  ON public.admin_audit_logs (target_user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- Privileges base (RLS se define en la migración siguiente)
-- -----------------------------------------------------------------------------

REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.hourly_rates FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.overtime_entries FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.payments FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.payment_entries FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.personal_audit_logs FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.admin_audit_logs FROM PUBLIC, anon;

GRANT SELECT ON TABLE public.profiles TO authenticated;
-- Solo columnas no privilegiadas actualizables por el cliente
GRANT UPDATE (
  full_name,
  theme_preference,
  onboarding_completed,
  updated_at
) ON TABLE public.profiles TO authenticated;

GRANT SELECT, INSERT ON TABLE public.hourly_rates TO authenticated;
-- Historial de tarifas: sin UPDATE/DELETE desde el cliente

GRANT SELECT ON TABLE public.overtime_entries TO authenticated;
-- Escrituras de horas extras solo vía funciones SECURITY DEFINER

GRANT SELECT ON TABLE public.payments TO authenticated;
GRANT SELECT ON TABLE public.payment_entries TO authenticated;

GRANT SELECT ON TABLE public.personal_audit_logs TO authenticated;
GRANT SELECT ON TABLE public.admin_audit_logs TO authenticated;

COMMENT ON TABLE public.overtime_entries IS
  'Datos laborales personales. RLS: solo el dueño. Los admins NO pueden leer ni escribir horas extras ajenas.';
COMMENT ON TABLE public.hourly_rates IS
  'Tarifas personales. RLS: solo el dueño. Sin bypass admin.';
COMMENT ON TABLE public.payments IS
  'Pagos personales. RLS: solo el dueño. Sin bypass admin.';
COMMENT ON TABLE public.payment_entries IS
  'Asociaciones pago–entrada. RLS: solo el dueño. Sin bypass admin.';
