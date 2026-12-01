"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { requireAdmin } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { createUserSchema } from "@/lib/validations/auth";
import { usernameToEmail } from "@/lib/auth/username";
import { PASSWORD_MIN } from "@/config/app";
import type { Profile, UserRole } from "@/lib/supabase/types";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function generateTempPassword() {
  let pwd = randomBytes(18).toString("base64url");
  while (pwd.length < PASSWORD_MIN) {
    pwd += randomBytes(8).toString("base64url");
  }
  return pwd.slice(0, 48);
}

export async function createUserAction(
  raw: unknown,
): Promise<ActionResult<{ temporaryPassword: string; username: string }>> {
  const { profile: actor } = await requireAdmin();
  const parsed = createUserSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const temporaryPassword =
    parsed.data.temporaryPassword ?? generateTempPassword();
  const email = usernameToEmail(parsed.data.username);
  const admin = createAdminClient();

  const { data: created, error: authError } =
    await admin.auth.admin.createUser({
      email,
      password: temporaryPassword,
      email_confirm: true,
      user_metadata: {
        username: parsed.data.username,
        full_name: parsed.data.fullName,
      },
    });

  if (authError || !created.user) {
    return {
      ok: false,
      error: authError?.message?.toLowerCase().includes("already")
        ? "Ese nombre de usuario ya existe"
        : "No se pudo crear la cuenta",
    };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    username: parsed.data.username,
    full_name: parsed.data.fullName,
    role: parsed.data.role,
    is_active: parsed.data.isActive,
    must_change_password: true,
    onboarding_completed: false,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return {
      ok: false,
      error: "No se pudo crear el perfil. Se revirtió Auth.",
    };
  }

  await admin.from("admin_audit_logs").insert({
    actor_user_id: actor.id,
    target_user_id: created.user.id,
    action: "user_created",
    metadata: {
      username: parsed.data.username,
      role: parsed.data.role,
    },
  });

  revalidatePath("/administracion");
  return {
    ok: true,
    data: {
      temporaryPassword,
      username: parsed.data.username,
    },
  };
}

export async function listUsersAction() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, username, full_name, role, is_active, created_at, must_change_password, onboarding_completed",
    )
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function setUserActiveAction(
  userId: string,
  isActive: boolean,
): Promise<ActionResult> {
  const { profile: actor } = await requireAdmin();
  if (userId === actor.id && !isActive) {
    return { ok: false, error: "No podés desactivar tu propia cuenta" };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_user_active", {
    p_user_id: userId,
    p_is_active: isActive,
  });

  if (error) {
    return {
      ok: false,
      error: error.message || "No se pudo actualizar el estado",
    };
  }

  if (!isActive) {
    const admin = createAdminClient();
    try {
      await admin.auth.admin.signOut(userId, "global");
    } catch {
      // ignore
    }
  }

  revalidatePath("/administracion");
  return { ok: true, data: undefined };
}

export async function setUserRoleAction(
  userId: string,
  role: UserRole,
): Promise<ActionResult<Profile>> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_set_user_role", {
    p_user_id: userId,
    p_role: role,
  });

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "No se pudo actualizar el rol",
    };
  }

  revalidatePath("/administracion");
  return { ok: true, data };
}

export async function updateFullNameAction(
  userId: string,
  fullName: string,
): Promise<ActionResult<Profile>> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_update_full_name", {
    p_user_id: userId,
    p_full_name: fullName,
  });

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "No se pudo actualizar el nombre",
    };
  }

  revalidatePath("/administracion");
  return { ok: true, data };
}

export async function resetPasswordAction(
  userId: string,
): Promise<ActionResult<{ temporaryPassword: string }>> {
  await requireAdmin();
  const temporaryPassword = generateTempPassword();
  const admin = createAdminClient();

  const { error } = await admin.auth.admin.updateUserById(userId, {
    password: temporaryPassword,
  });
  if (error) {
    return { ok: false, error: "No se pudo restablecer la contraseña" };
  }

  try {
    await admin.auth.admin.signOut(userId, "global");
  } catch {
    // ignore
  }

  const supabase = await createClient();
  const { error: flagError } = await supabase.rpc(
    "admin_force_password_change",
    { p_user_id: userId },
  );

  if (flagError) {
    return {
      ok: false,
      error: "Contraseña actualizada pero no se pudo forzar el cambio",
    };
  }

  revalidatePath("/administracion");
  return { ok: true, data: { temporaryPassword } };
}

export type AdminDashboardStats = {
  total: number;
  active: number;
  inactive: number;
  admins: number;
};

export async function getAdminStatsAction(): Promise<AdminDashboardStats> {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("role, is_active");

  const rows = data ?? [];
  return {
    total: rows.length,
    active: rows.filter((r) => r.is_active).length,
    inactive: rows.filter((r) => !r.is_active).length,
    admins: rows.filter((r) => r.role === "ADMIN").length,
  };
}

/** Alias pedido en el brief / clientes. */
export const getAdminDashboardStatsAction = getAdminStatsAction;
export const createUser = createUserAction;
export const listUsers = listUsersAction;
export const resetPassword = resetPasswordAction;
export const setActive = setUserActiveAction;
export const setRole = setUserRoleAction;
