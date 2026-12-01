"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireOnboardingDone } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/actions/types";
import type { ThemePreference } from "@/lib/supabase/types";

const themes = new Set<ThemePreference>(["light", "dark", "system"]);

export async function updateThemePreferenceAction(
  theme: ThemePreference,
): Promise<ActionResult> {
  await requireOnboardingDone();
  if (!themes.has(theme)) {
    return { ok: false, error: "Tema inválido" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sesión inválida" };

  const { error } = await supabase
    .from("profiles")
    .update({ theme_preference: theme })
    .eq("id", user.id);

  if (error) {
    return { ok: false, error: "No se pudo guardar el tema" };
  }

  revalidatePath("/perfil");
  return { ok: true, data: undefined };
}
