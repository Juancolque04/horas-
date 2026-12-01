import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/supabase/types";

export type SessionUser = {
  user: User;
  profile: Profile;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile) return null;

  return { user, profile };
}

export async function requireUser(): Promise<SessionUser> {
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login");
  }
  return session;
}

/** Usuario autenticado y con cuenta activa (password/onboarding pueden faltar). */
export async function requireActiveUser(): Promise<SessionUser> {
  const session = await requireUser();
  if (!session.profile.is_active) {
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/login?motivo=inactiva");
  }
  return session;
}

/** Alias explícito para layouts de onboarding. */
export const requireActiveAccount = requireActiveUser;

export async function requirePasswordOk(): Promise<SessionUser> {
  const session = await requireActiveUser();
  if (session.profile.must_change_password) {
    redirect("/cambiar-contrasena");
  }
  return session;
}

export async function requireOnboardingDone(): Promise<SessionUser> {
  const session = await requirePasswordOk();
  if (!session.profile.onboarding_completed) {
    redirect("/bienvenida");
  }
  return session;
}

export async function requireAdmin(): Promise<SessionUser> {
  const session = await requireOnboardingDone();
  if (session.profile.role !== "ADMIN") {
    redirect("/inicio");
  }
  return session;
}

export { postAuthPath } from "@/lib/auth/session-path";
