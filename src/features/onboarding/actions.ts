"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requirePasswordOk } from "@/lib/auth/session";
import {
  hourlyRateSchema,
  pesosToValidatedCents,
} from "@/lib/validations/rates";
import { getTodayLocalDate } from "@/lib/dates";
import type { ActionResult } from "@/lib/actions/types";

export async function completeWelcomeAction(): Promise<
  ActionResult<{ redirectTo: string }>
> {
  const { profile } = await requirePasswordOk();
  if (profile.onboarding_completed) {
    return { ok: true, data: { redirectTo: "/inicio" } };
  }
  return { ok: true, data: { redirectTo: "/tarifa" } };
}

export async function saveInitialRate(
  raw: unknown,
): Promise<ActionResult<{ redirectTo: string }>> {
  const { profile } = await requirePasswordOk();
  if (profile.onboarding_completed) {
    return { ok: true, data: { redirectTo: "/inicio" } };
  }

  const parsed = hourlyRateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  let amountCents: number;
  try {
    amountCents = pesosToValidatedCents(parsed.data.amountPesos);
  } catch {
    return { ok: false, error: "Tarifa fuera de límites" };
  }

  const effectiveFrom = parsed.data.effectiveFrom || getTodayLocalDate();
  const supabase = await createClient();

  const { error } = await supabase.from("hourly_rates").insert({
    user_id: profile.id,
    amount_cents: amountCents,
    effective_from: effectiveFrom,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        error: "Ya existe una tarifa con esa fecha de vigencia",
      };
    }
    return { ok: false, error: "No se pudo guardar la tarifa" };
  }

  return { ok: true, data: { redirectTo: "/tarifa?listo=1" } };
}

export const saveInitialRateAction = saveInitialRate;

export async function completeOnboarding(): Promise<
  ActionResult<{ redirectTo: string }>
> {
  const { profile } = await requirePasswordOk();
  if (profile.onboarding_completed) {
    return { ok: true, data: { redirectTo: "/inicio" } };
  }

  const supabase = await createClient();

  const { count, error: countError } = await supabase
    .from("hourly_rates")
    .select("id", { count: "exact", head: true })
    .eq("user_id", profile.id);

  if (countError) {
    return { ok: false, error: "No se pudo verificar tu tarifa" };
  }
  if (!count || count < 1) {
    return {
      ok: false,
      error: "Primero cargá al menos una tarifa horaria",
    };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ onboarding_completed: true })
    .eq("id", profile.id);

  if (error) {
    return { ok: false, error: "No se pudo completar la configuración" };
  }

  revalidatePath("/", "layout");
  return { ok: true, data: { redirectTo: "/inicio" } };
}

export const completeOnboardingAction = completeOnboarding;
