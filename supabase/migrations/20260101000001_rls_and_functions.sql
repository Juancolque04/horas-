-- =============================================================================
-- Horas+ — RLS, helpers auth y funciones SECURITY DEFINER
--
-- REGLA DE PRIVACIDAD CLAVE:
-- Los administradores NO pueden acceder a overtime_entries, hourly_rates,
-- payments, payment_entries ni personal_audit_logs de otros usuarios vía RLS.
-- No hay bypass admin sobre datos laborales.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Auth helpers (SECURITY DEFINER, search_path fijo — evita recursión RLS)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
  SELECT p.role
  FROM public.profiles AS p
  WHERE p.id = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS p
    WHERE p.id = (SELECT auth.uid())
      AND p.role = 'ADMIN'::public.user_role
      AND p.is_active = true
  );
$$;

-- Usuario activo y habilitado para operaciones normales (no forzado a cambiar clave)
CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_active = true
      AND p.must_change_password = false
  );
$$;

-- Activo aunque deba cambiar contraseña (p. ej. completar cambio de clave)
CREATE OR REPLACE FUNCTION public.is_active_account()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.assert_active_user()
RETURNS void
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
BEGIN
  IF NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Usuario inactivo o debe cambiar la contraseña'
      USING ERRCODE = '42501';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.assert_admin()
RETURNS void
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Se requiere rol ADMIN activo'
      USING ERRCODE = '42501';
  END IF;
END;
$$;

-- Flag de sesión para actualizar columnas privilegiadas solo desde funciones admin
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_bypass text;
BEGIN
  v_bypass := nullif(current_setting('app.bypass_profile_guard', true), '');

  IF TG_OP = 'UPDATE' THEN
    IF (
      NEW.role IS DISTINCT FROM OLD.role
      OR NEW.is_active IS DISTINCT FROM OLD.is_active
      OR NEW.must_change_password IS DISTINCT FROM OLD.must_change_password
      OR NEW.username IS DISTINCT FROM OLD.username
    ) AND coalesce(v_bypass, '') <> 'on' THEN
      RAISE EXCEPTION 'No se pueden modificar columnas privilegiadas del perfil desde el cliente'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_protect_privileged ON public.profiles;
CREATE TRIGGER profiles_protect_privileged
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileged_columns();

-- -----------------------------------------------------------------------------
-- Auditoría personal (insert interno)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.write_personal_audit(
  p_action text,
  p_entity_type text,
  p_entity_id uuid DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.personal_audit_logs (
    user_id, action, entity_type, entity_id, metadata
  ) VALUES (
    v_uid, p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.write_admin_audit(
  p_action text,
  p_target_user_id uuid DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.admin_audit_logs (
    actor_user_id, target_user_id, action, metadata
  ) VALUES (
    v_uid, p_target_user_id, p_action, coalesce(p_metadata, '{}'::jsonb)
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- Tarifa aplicable
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_applicable_rate(
  p_user_id uuid,
  p_date date
)
RETURNS TABLE (amount_cents integer, rate_id uuid)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
BEGIN
  -- Solo la propia tarifa (también cuando se llama desde otras funciones del dueño).
  IF p_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'No se pueden consultar tarifas de otro usuario'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT hr.amount_cents, hr.id
  FROM public.hourly_rates AS hr
  WHERE hr.user_id = p_user_id
    AND hr.effective_from <= p_date
  ORDER BY hr.effective_from DESC
  LIMIT 1;
END;
$$;

-- -----------------------------------------------------------------------------
-- Completar cambio de contraseña (limpia must_change_password)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.complete_password_change()
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.profiles;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado' USING ERRCODE = '42501';
  END IF;

  IF NOT public.is_active_account() THEN
    RAISE EXCEPTION 'Cuenta inactiva' USING ERRCODE = '42501';
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);

  UPDATE public.profiles
  SET must_change_password = false
  WHERE id = v_uid
  RETURNING * INTO v_row;

  PERFORM set_config('app.bypass_profile_guard', 'off', true);

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Perfil no encontrado' USING ERRCODE = 'P0002';
  END IF;

  PERFORM public.write_personal_audit(
    'password_change_completed',
    'profile',
    v_uid,
    '{}'::jsonb
  );

  RETURN v_row;
END;
$$;

-- -----------------------------------------------------------------------------
-- Horas extras
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_overtime_entry(
  p_work_date date,
  p_start_at timestamptz,
  p_end_at timestamptz,
  p_reason text,
  p_idempotency_key uuid DEFAULT NULL
)
RETURNS public.overtime_entries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_duration integer;
  v_rate record;
  v_amount integer;
  v_row public.overtime_entries;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado' USING ERRCODE = '42501';
  END IF;

  PERFORM public.assert_active_user();

  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_row
    FROM public.overtime_entries AS oe
    WHERE oe.user_id = v_uid
      AND oe.idempotency_key = p_idempotency_key;

    IF FOUND THEN
      RETURN v_row;
    END IF;
  END IF;

  IF p_end_at <= p_start_at THEN
    RAISE EXCEPTION 'end_at debe ser posterior a start_at'
      USING ERRCODE = '22000';
  END IF;

  v_duration := round(
    extract(epoch FROM (p_end_at - p_start_at)) / 60.0
  )::integer;

  IF v_duration <= 0 OR v_duration >= 1440 THEN
    RAISE EXCEPTION 'duration_minutes fuera de rango (1..1439)'
      USING ERRCODE = '22000';
  END IF;

  IF char_length(trim(coalesce(p_reason, ''))) = 0
     OR char_length(coalesce(p_reason, '')) > 500 THEN
    RAISE EXCEPTION 'reason inválido' USING ERRCODE = '22000';
  END IF;

  SELECT r.amount_cents, r.rate_id
  INTO v_rate
  FROM public.get_applicable_rate(v_uid, p_work_date) AS r;

  IF v_rate.rate_id IS NULL THEN
    RAISE EXCEPTION 'No hay tarifa horaria aplicable para la fecha %', p_work_date
      USING ERRCODE = 'P0002';
  END IF;

  -- Redondeo half-up (half away from zero) para montos positivos
  v_amount := round(
    (v_duration::numeric * v_rate.amount_cents::numeric) / 60.0,
    0
  )::integer;

  BEGIN
    INSERT INTO public.overtime_entries (
      user_id,
      work_date,
      start_at,
      end_at,
      duration_minutes,
      reason,
      hourly_rate_id,
      hourly_rate_snapshot_cents,
      amount_cents,
      idempotency_key
    ) VALUES (
      v_uid,
      p_work_date,
      p_start_at,
      p_end_at,
      v_duration,
      trim(p_reason),
      v_rate.rate_id,
      v_rate.amount_cents,
      v_amount,
      p_idempotency_key
    )
    RETURNING * INTO v_row;
  EXCEPTION
    WHEN unique_violation THEN
      IF p_idempotency_key IS NOT NULL THEN
        SELECT * INTO v_row
        FROM public.overtime_entries AS oe
        WHERE oe.user_id = v_uid
          AND oe.idempotency_key = p_idempotency_key;
        IF FOUND THEN
          RETURN v_row;
        END IF;
      END IF;
      RAISE;
  END;

  PERFORM public.write_personal_audit(
    'overtime_created',
    'overtime_entry',
    v_row.id,
    jsonb_build_object(
      'amount_cents', v_row.amount_cents,
      'duration_minutes', v_row.duration_minutes,
      'work_date', v_row.work_date
    )
  );

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_overtime_entry(
  p_id uuid,
  p_work_date date,
  p_start_at timestamptz,
  p_end_at timestamptz,
  p_reason text
)
RETURNS public.overtime_entries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_duration integer;
  v_rate record;
  v_amount integer;
  v_row public.overtime_entries;
  v_paid boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado' USING ERRCODE = '42501';
  END IF;

  PERFORM public.assert_active_user();

  SELECT * INTO v_row
  FROM public.overtime_entries AS oe
  WHERE oe.id = p_id
    AND oe.user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Entrada no encontrada' USING ERRCODE = 'P0002';
  END IF;

  IF v_row.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'No se puede editar una entrada eliminada'
      USING ERRCODE = '22000';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.payment_entries AS pe
    WHERE pe.overtime_entry_id = p_id
      AND pe.released_at IS NULL
  ) INTO v_paid;

  IF v_paid THEN
    RAISE EXCEPTION 'No se puede editar una entrada ya incluida en un pago activo'
      USING ERRCODE = '22000';
  END IF;

  IF p_end_at <= p_start_at THEN
    RAISE EXCEPTION 'end_at debe ser posterior a start_at'
      USING ERRCODE = '22000';
  END IF;

  v_duration := round(
    extract(epoch FROM (p_end_at - p_start_at)) / 60.0
  )::integer;

  IF v_duration <= 0 OR v_duration >= 1440 THEN
    RAISE EXCEPTION 'duration_minutes fuera de rango (1..1439)'
      USING ERRCODE = '22000';
  END IF;

  IF char_length(trim(coalesce(p_reason, ''))) = 0
     OR char_length(coalesce(p_reason, '')) > 500 THEN
    RAISE EXCEPTION 'reason inválido' USING ERRCODE = '22000';
  END IF;

  SELECT r.amount_cents, r.rate_id
  INTO v_rate
  FROM public.get_applicable_rate(v_uid, p_work_date) AS r;

  IF v_rate.rate_id IS NULL THEN
    RAISE EXCEPTION 'No hay tarifa horaria aplicable para la fecha %', p_work_date
      USING ERRCODE = 'P0002';
  END IF;

  v_amount := round(
    (v_duration::numeric * v_rate.amount_cents::numeric) / 60.0,
    0
  )::integer;

  UPDATE public.overtime_entries
  SET
    work_date = p_work_date,
    start_at = p_start_at,
    end_at = p_end_at,
    duration_minutes = v_duration,
    reason = trim(p_reason),
    hourly_rate_id = v_rate.rate_id,
    hourly_rate_snapshot_cents = v_rate.amount_cents,
    amount_cents = v_amount
  WHERE id = p_id
    AND user_id = v_uid
  RETURNING * INTO v_row;

  PERFORM public.write_personal_audit(
    'overtime_updated',
    'overtime_entry',
    v_row.id,
    jsonb_build_object(
      'amount_cents', v_row.amount_cents,
      'duration_minutes', v_row.duration_minutes
    )
  );

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.soft_delete_overtime_entry(p_id uuid)
RETURNS public.overtime_entries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.overtime_entries;
  v_paid boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado' USING ERRCODE = '42501';
  END IF;

  PERFORM public.assert_active_user();

  SELECT * INTO v_row
  FROM public.overtime_entries AS oe
  WHERE oe.id = p_id
    AND oe.user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Entrada no encontrada' USING ERRCODE = 'P0002';
  END IF;

  IF v_row.deleted_at IS NOT NULL THEN
    RETURN v_row;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.payment_entries AS pe
    WHERE pe.overtime_entry_id = p_id
      AND pe.released_at IS NULL
  ) INTO v_paid;

  IF v_paid THEN
    RAISE EXCEPTION 'No se puede eliminar una entrada incluida en un pago activo'
      USING ERRCODE = '22000';
  END IF;

  UPDATE public.overtime_entries
  SET deleted_at = now()
  WHERE id = p_id
    AND user_id = v_uid
  RETURNING * INTO v_row;

  PERFORM public.write_personal_audit(
    'overtime_soft_deleted',
    'overtime_entry',
    v_row.id,
    '{}'::jsonb
  );

  RETURN v_row;
END;
$$;

-- -----------------------------------------------------------------------------
-- Pagos
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_payment_for_entries(
  p_entry_ids uuid[],
  p_payment_date date,
  p_notes text DEFAULT NULL,
  p_idempotency_key uuid DEFAULT NULL
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_payment public.payments;
  v_total_amount integer := 0;
  v_total_duration integer := 0;
  v_distinct_count integer;
  v_locked_count integer;
  v_entry public.overtime_entries;
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado' USING ERRCODE = '42501';
  END IF;

  PERFORM public.assert_active_user();

  IF p_entry_ids IS NULL OR cardinality(p_entry_ids) = 0 THEN
    RAISE EXCEPTION 'Se requiere al menos una entrada' USING ERRCODE = '22000';
  END IF;

  SELECT count(DISTINCT x) INTO v_distinct_count
  FROM unnest(p_entry_ids) AS x;

  IF v_distinct_count <> cardinality(p_entry_ids) THEN
    RAISE EXCEPTION 'p_entry_ids contiene duplicados' USING ERRCODE = '22000';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_payment
    FROM public.payments AS p
    WHERE p.user_id = v_uid
      AND p.idempotency_key = p_idempotency_key;

    IF FOUND THEN
      RETURN v_payment;
    END IF;
  END IF;

  IF p_notes IS NOT NULL AND char_length(p_notes) > 1000 THEN
    RAISE EXCEPTION 'notes demasiado largo' USING ERRCODE = '22000';
  END IF;

  -- Bloquear filas en orden estable para evitar deadlocks
  SELECT count(*) INTO v_locked_count
  FROM public.overtime_entries AS oe
  WHERE oe.user_id = v_uid
    AND oe.id = ANY (p_entry_ids)
  FOR UPDATE;

  IF v_locked_count <> v_distinct_count THEN
    RAISE EXCEPTION 'Una o más entradas no existen o no pertenecen al usuario'
      USING ERRCODE = 'P0002';
  END IF;

  -- Validar pendientes (no eliminadas, sin pago activo)
  IF EXISTS (
    SELECT 1
    FROM public.overtime_entries AS oe
    WHERE oe.user_id = v_uid
      AND oe.id = ANY (p_entry_ids)
      AND oe.deleted_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Hay entradas eliminadas en la selección'
      USING ERRCODE = '22000';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.payment_entries AS pe
    WHERE pe.overtime_entry_id = ANY (p_entry_ids)
      AND pe.released_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Una o más entradas ya están incluidas en un pago activo'
      USING ERRCODE = '22000';
  END IF;

  SELECT
    coalesce(sum(oe.amount_cents), 0)::integer,
    coalesce(sum(oe.duration_minutes), 0)::integer
  INTO v_total_amount, v_total_duration
  FROM public.overtime_entries AS oe
  WHERE oe.user_id = v_uid
    AND oe.id = ANY (p_entry_ids);

  IF v_total_duration <= 0 THEN
    RAISE EXCEPTION 'Duración total inválida' USING ERRCODE = '22000';
  END IF;

  BEGIN
    INSERT INTO public.payments (
      user_id,
      payment_date,
      total_amount_cents,
      total_duration_minutes,
      notes,
      status,
      idempotency_key
    ) VALUES (
      v_uid,
      p_payment_date,
      v_total_amount,
      v_total_duration,
      nullif(trim(coalesce(p_notes, '')), ''),
      'ACTIVE'::public.payment_status,
      p_idempotency_key
    )
    RETURNING * INTO v_payment;
  EXCEPTION
    WHEN unique_violation THEN
      IF p_idempotency_key IS NOT NULL THEN
        SELECT * INTO v_payment
        FROM public.payments AS p
        WHERE p.user_id = v_uid
          AND p.idempotency_key = p_idempotency_key;
        IF FOUND THEN
          RETURN v_payment;
        END IF;
      END IF;
      RAISE;
  END;

  FOREACH v_id IN ARRAY p_entry_ids
  LOOP
    SELECT * INTO v_entry
    FROM public.overtime_entries AS oe
    WHERE oe.id = v_id
      AND oe.user_id = v_uid;

    INSERT INTO public.payment_entries (
      user_id,
      payment_id,
      overtime_entry_id,
      amount_snapshot_cents,
      duration_snapshot_minutes
    ) VALUES (
      v_uid,
      v_payment.id,
      v_entry.id,
      v_entry.amount_cents,
      v_entry.duration_minutes
    );
  END LOOP;

  PERFORM public.write_personal_audit(
    'payment_created',
    'payment',
    v_payment.id,
    jsonb_build_object(
      'entry_count', v_distinct_count,
      'total_amount_cents', v_total_amount,
      'total_duration_minutes', v_total_duration
    )
  );

  RETURN v_payment;
END;
$$;

CREATE OR REPLACE FUNCTION public.reverse_payment(
  p_payment_id uuid,
  p_reason text
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_payment public.payments;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado' USING ERRCODE = '42501';
  END IF;

  PERFORM public.assert_active_user();

  IF char_length(trim(coalesce(p_reason, ''))) = 0 THEN
    RAISE EXCEPTION 'Se requiere motivo de reversión' USING ERRCODE = '22000';
  END IF;

  SELECT * INTO v_payment
  FROM public.payments AS p
  WHERE p.id = p_payment_id
    AND p.user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pago no encontrado' USING ERRCODE = 'P0002';
  END IF;

  IF v_payment.status = 'REVERSED'::public.payment_status THEN
    RETURN v_payment;
  END IF;

  UPDATE public.payments
  SET
    status = 'REVERSED'::public.payment_status,
    reversed_at = now(),
    reversal_reason = trim(p_reason)
  WHERE id = p_payment_id
    AND user_id = v_uid
  RETURNING * INTO v_payment;

  UPDATE public.payment_entries
  SET released_at = now()
  WHERE payment_id = p_payment_id
    AND user_id = v_uid
    AND released_at IS NULL;

  PERFORM public.write_personal_audit(
    'payment_reversed',
    'payment',
    v_payment.id,
    jsonb_build_object('reason', trim(p_reason))
  );

  RETURN v_payment;
END;
$$;

-- -----------------------------------------------------------------------------
-- Funciones admin (NO leen datos laborales ajenos)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_set_user_active(
  p_user_id uuid,
  p_is_active boolean
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_row public.profiles;
  v_admin_count integer;
BEGIN
  PERFORM public.assert_admin();

  IF p_user_id = auth.uid() AND p_is_active = false THEN
    RAISE EXCEPTION 'No podés desactivar tu propia cuenta'
      USING ERRCODE = '22000';
  END IF;

  SELECT * INTO v_row
  FROM public.profiles AS p
  WHERE p.id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado' USING ERRCODE = 'P0002';
  END IF;

  IF v_row.role = 'ADMIN'::public.user_role
     AND v_row.is_active = true
     AND p_is_active = false THEN
    SELECT count(*) INTO v_admin_count
    FROM public.profiles AS p
    WHERE p.role = 'ADMIN'::public.user_role
      AND p.is_active = true;

    IF v_admin_count <= 1 THEN
      RAISE EXCEPTION 'No se puede desactivar al último administrador activo'
        USING ERRCODE = '22000';
    END IF;
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);

  UPDATE public.profiles
  SET is_active = p_is_active
  WHERE id = p_user_id
  RETURNING * INTO v_row;

  PERFORM set_config('app.bypass_profile_guard', 'off', true);

  PERFORM public.write_admin_audit(
    'admin_set_user_active',
    p_user_id,
    jsonb_build_object('is_active', p_is_active)
  );

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_user_role(
  p_user_id uuid,
  p_role public.user_role
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_row public.profiles;
  v_admin_count integer;
BEGIN
  PERFORM public.assert_admin();

  SELECT * INTO v_row
  FROM public.profiles AS p
  WHERE p.id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado' USING ERRCODE = 'P0002';
  END IF;

  IF v_row.role = 'ADMIN'::public.user_role
     AND p_role = 'USER'::public.user_role
     AND v_row.is_active = true THEN
    SELECT count(*) INTO v_admin_count
    FROM public.profiles AS p
    WHERE p.role = 'ADMIN'::public.user_role
      AND p.is_active = true;

    IF v_admin_count <= 1 THEN
      RAISE EXCEPTION 'No se puede degradar al último administrador activo'
        USING ERRCODE = '22000';
    END IF;
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);

  UPDATE public.profiles
  SET role = p_role
  WHERE id = p_user_id
  RETURNING * INTO v_row;

  PERFORM set_config('app.bypass_profile_guard', 'off', true);

  PERFORM public.write_admin_audit(
    'admin_set_user_role',
    p_user_id,
    jsonb_build_object('role', p_role::text)
  );

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_full_name(
  p_user_id uuid,
  p_full_name text
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_row public.profiles;
BEGIN
  PERFORM public.assert_admin();

  IF char_length(trim(coalesce(p_full_name, ''))) = 0
     OR char_length(coalesce(p_full_name, '')) > 200 THEN
    RAISE EXCEPTION 'full_name inválido' USING ERRCODE = '22000';
  END IF;

  UPDATE public.profiles
  SET full_name = trim(p_full_name)
  WHERE id = p_user_id
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Usuario no encontrado' USING ERRCODE = 'P0002';
  END IF;

  PERFORM public.write_admin_audit(
    'admin_update_full_name',
    p_user_id,
    jsonb_build_object('full_name', trim(p_full_name))
  );

  RETURN v_row;
END;
$$;

-- -----------------------------------------------------------------------------
-- RLS — habilitar en todas las tablas
-- -----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hourly_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.overtime_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personal_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.hourly_rates FORCE ROW LEVEL SECURITY;
ALTER TABLE public.overtime_entries FORCE ROW LEVEL SECURITY;
ALTER TABLE public.payments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.payment_entries FORCE ROW LEVEL SECURITY;
ALTER TABLE public.personal_audit_logs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs FORCE ROW LEVEL SECURITY;

-- profiles -------------------------------------------------------------------

CREATE POLICY profiles_select_own
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = (SELECT auth.uid()));

CREATE POLICY profiles_select_admin
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY profiles_update_own_nonprivileged
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (
    id = (SELECT auth.uid())
    AND public.is_active_user()
  )
  WITH CHECK (
    id = (SELECT auth.uid())
    AND public.is_active_user()
  );

-- hourly_rates — SOLO dueño (sin bypass admin) --------------------------------

CREATE POLICY hourly_rates_select_own
  ON public.hourly_rates
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY hourly_rates_insert_own
  ON public.hourly_rates
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND public.is_active_user()
  );

-- overtime_entries — SOLO dueño (sin bypass admin) ----------------------------

CREATE POLICY overtime_entries_select_own
  ON public.overtime_entries
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- payments — SOLO dueño (sin bypass admin) ------------------------------------

CREATE POLICY payments_select_own
  ON public.payments
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- payment_entries — SOLO dueño (sin bypass admin) -----------------------------

CREATE POLICY payment_entries_select_own
  ON public.payment_entries
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- personal_audit_logs — SOLO dueño --------------------------------------------

CREATE POLICY personal_audit_logs_select_own
  ON public.personal_audit_logs
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- admin_audit_logs — solo admins activos --------------------------------------

CREATE POLICY admin_audit_logs_select_admin
  ON public.admin_audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- Grants EXECUTE
-- -----------------------------------------------------------------------------

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_active_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_active_account() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.assert_active_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.assert_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.write_personal_audit(text, text, uuid, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.write_admin_audit(text, uuid, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_applicable_rate(uuid, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.complete_password_change() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_overtime_entry(date, timestamptz, timestamptz, text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_overtime_entry(uuid, date, timestamptz, timestamptz, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.soft_delete_overtime_entry(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_payment_for_entries(uuid[], date, text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reverse_payment(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_set_user_active(uuid, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_set_user_role(uuid, public.user_role) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_update_full_name(uuid, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_account() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_applicable_rate(uuid, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_password_change() TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_overtime_entry(date, timestamptz, timestamptz, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_overtime_entry(uuid, date, timestamptz, timestamptz, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.soft_delete_overtime_entry(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_payment_for_entries(uuid[], date, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reverse_payment(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_user_active(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(uuid, public.user_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_full_name(uuid, text) TO authenticated;

-- Internas: no exponer assert_*/write_* audit al cliente (solo uso desde otras funciones)
-- Si se invocan desde el mismo rol owner vía otras SECURITY DEFINER, no necesitan GRANT.

COMMENT ON FUNCTION public.create_overtime_entry IS
  'Crea hora extra del usuario autenticado. Admins no pueden crear entradas ajenas.';
COMMENT ON POLICY overtime_entries_select_own ON public.overtime_entries IS
  'Privacidad: solo el dueño. Sin bypass admin sobre datos laborales.';
COMMENT ON POLICY hourly_rates_select_own ON public.hourly_rates IS
  'Privacidad: solo el dueño. Sin bypass admin.';
COMMENT ON POLICY payments_select_own ON public.payments IS
  'Privacidad: solo el dueño. Sin bypass admin.';
