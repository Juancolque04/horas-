-- Proyectos nuevos de Supabase no exponen tablas a service_role por defecto.
-- El cliente admin (bootstrap, alta de usuarios, reset de password) lo necesita.
-- service_role bypasea RLS; estos GRANT solo habilitan el acceso a nivel tabla.

GRANT USAGE ON SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.hourly_rates TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.overtime_entries TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.payments TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.payment_entries TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.personal_audit_logs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.admin_audit_logs TO service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
