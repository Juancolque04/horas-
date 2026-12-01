"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { usernameToEmail } from "@/lib/auth/username";
import { AUTH_ERRORS, mapAuthErrorMessage } from "@/lib/auth/errors";
import { postAuthPath, requireActiveUser, requireUser } from "@/lib/auth/session";
import {
  changePasswordSchema,
  firstPasswordSchema,
  loginSchema,
} from "@/lib/validations/auth";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { safeRedirectPath } from "@/lib/security/safe-redirect";
import type { ActionResult } from "@/lib/actions/types";

async function loginRateKey(username: string): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return `login:${fwd}:${username.toLowerCase()}`;
}

/**
 * Login preferido: el cliente hace signInWithPassword en el navegador
 * (evita problemas de fetch servidor→Docker local) y luego llama esto.
 */
export async function resolvePostLoginPathAction(
  redirectTo?: string | null,
): Promise<ActionResult<{ redirectTo: string }>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: AUTH_ERRORS.loginFailed };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    return { ok: false, error: AUTH_ERRORS.loginFailed };
  }

  const destination =
    profile.must_change_password || !profile.onboarding_completed
      ? postAuthPath(profile)
      : safeRedirectPath(redirectTo, postAuthPath(profile));

  return { ok: true, data: { redirectTo: destination } };
}

/** Compat: login completo en servidor (puede fallar contra Supabase local en algunos entornos). */
export async function loginAction(
  raw: unknown,
  redirectTo?: string | null,
): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: AUTH_ERRORS.loginFailed };
  }

  const { username, password } = parsed.data;
  const key = await loginRateKey(username);
  const limit = checkRateLimit(key);
  if (!limit.allowed) {
    return { ok: false, error: AUTH_ERRORS.rateLimited };
  }

  const email = usernameToEmail(username);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user || !data.session) {
    return { ok: false, error: mapAuthErrorMessage(error?.message) };
  }

  return resolvePostLoginPathAction(redirectTo);
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function changePasswordAction(
  raw: unknown,
): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = changePasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? AUTH_ERRORS.generic,
    };
  }

  const { currentPassword, newPassword } = parsed.data;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { ok: false, error: AUTH_ERRORS.sessionRequired };
  }

  const { error: reauthError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });
  if (reauthError) {
    return { ok: false, error: AUTH_ERRORS.currentPasswordWrong };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { ok: false, error: AUTH_ERRORS.weakPassword };
  }

  return { ok: true, data: undefined };
}

export async function changeFirstPasswordAction(
  raw: unknown,
): Promise<ActionResult<{ redirectTo: string }>> {
  const { profile } = await requireActiveUser();
  if (!profile.must_change_password) {
    return { ok: true, data: { redirectTo: postAuthPath(profile) } };
  }

  const parsed = firstPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? AUTH_ERRORS.generic,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.newPassword,
  });
  if (error) {
    return { ok: false, error: AUTH_ERRORS.weakPassword };
  }

  const { data: updated, error: rpcError } = await supabase.rpc(
    "complete_password_change",
  );
  if (rpcError || !updated) {
    return { ok: false, error: AUTH_ERRORS.generic };
  }

  return { ok: true, data: { redirectTo: postAuthPath(updated) } };
}

export async function getSessionProfileAction(): Promise<
  ActionResult<{ fullName: string; username: string; role: string }>
> {
  const session = await requireUser();
  return {
    ok: true,
    data: {
      fullName: session.profile.full_name,
      username: session.profile.username,
      role: session.profile.role,
    },
  };
}
