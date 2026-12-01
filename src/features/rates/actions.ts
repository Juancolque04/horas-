"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireActiveUser } from "@/lib/auth/session";
import {
  hourlyRateSchema,
  pesosToValidatedCents,
} from "@/lib/validations/rates";

export type ActionResult =
  | { ok: true }
  | { ok: false; error: string };

export async function createHourlyRateAction(
  raw: unknown,
): Promise<ActionResult> {
  const { profile } = await requireActiveUser();
  const parsed = hourlyRateSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  let amountCents: number;
  try {
    amountCents = pesosToValidatedCents(parsed.data.amountPesos);
  } catch {
    return { ok: false, error: "Tarifa fuera de límites" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("hourly_rates").insert({
    user_id: profile.id,
    amount_cents: amountCents,
    effective_from: parsed.data.effectiveFrom,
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

  revalidatePath("/perfil");
  revalidatePath("/inicio");
  revalidatePath("/bienvenida");
  revalidatePath("/tarifa");
  return { ok: true };
}
