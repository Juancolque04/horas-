-- Forzar cambio de contraseña (admin) — usada por resetPasswordAction

CREATE OR REPLACE FUNCTION public.admin_force_password_change(p_user_id uuid)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_catalog, public
AS $$
DECLARE
  v_row public.profiles;
BEGIN
  PERFORM public.assert_admin();

  SELECT * INTO v_row
  FROM public.profiles AS p
  WHERE p.id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado' USING ERRCODE = 'P0002';
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);

  UPDATE public.profiles
  SET must_change_password = true
  WHERE id = p_user_id
  RETURNING * INTO v_row;

  PERFORM set_config('app.bypass_profile_guard', 'off', true);

  PERFORM public.write_admin_audit(
    'admin_force_password_change',
    p_user_id,
    '{}'::jsonb
  );

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_force_password_change(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_force_password_change(uuid) TO authenticated;
