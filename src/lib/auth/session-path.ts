import type { Profile } from "@/lib/supabase/types";

/** Destino post-login / gates de onboarding. Seguro para cliente y servidor. */
export function postAuthPath(profile: Profile): string {
  if (!profile.is_active) return "/login?motivo=inactiva";
  if (profile.must_change_password) return "/cambiar-contrasena";
  if (!profile.onboarding_completed) return "/bienvenida";
  return "/inicio";
}
