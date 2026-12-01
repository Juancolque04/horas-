"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireActiveUser } from "@/lib/auth/session";
import {
  createPaymentSchema,
  reversePaymentSchema,
} from "@/lib/validations/payments";
import { getTodayLocalDate } from "@/lib/dates";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function createPaymentAction(
  raw: unknown,
): Promise<ActionResult<{ id: string }>> {
  await requireActiveUser();
  const parsed = createPaymentSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const { overtimeEntryIds, paymentDate, notes, idempotencyKey } = parsed.data;
  const today = getTodayLocalDate();
  if (paymentDate > today) {
    return { ok: false, error: "La fecha de cobro no puede ser futura" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_payment_for_entries", {
    p_entry_ids: overtimeEntryIds,
    p_payment_date: paymentDate,
    p_notes: notes ?? undefined,
    p_idempotency_key: idempotencyKey,
  });

  if (error) {
    if (
      error.message.includes("ALREADY_PAID") ||
      error.message.includes("already") ||
      error.code === "23505"
    ) {
      return {
        ok: false,
        error:
          "Alguna jornada ya fue cobrada. Actualizá la selección e intentá de nuevo.",
      };
    }
    if (error.message.includes("EMPTY") || error.message.includes("pending")) {
      return {
        ok: false,
        error: "No hay jornadas pendientes en el período seleccionado",
      };
    }
    console.error("create_payment_for_entries", error.code);
    return { ok: false, error: "No se pudo registrar el cobro. Intenta nuevamente." };
  }

  revalidatePath("/horas");
  revalidatePath("/inicio");
  revalidatePath("/estadisticas");

  const row = Array.isArray(data) ? data[0] : data;
  return { ok: true, data: { id: (row as { id: string }).id } };
}

export async function reversePaymentAction(
  raw: unknown,
): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = reversePaymentSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("reverse_payment", {
    p_payment_id: parsed.data.paymentId,
    p_reason: parsed.data.reversalReason,
  });

  if (error) {
    console.error("reverse_payment", error.code);
    return { ok: false, error: "No se pudo revertir el cobro. Intenta nuevamente." };
  }

  revalidatePath("/horas");
  revalidatePath("/inicio");
  revalidatePath("/estadisticas");
  return { ok: true, data: undefined };
}

export async function previewPendingByRangeAction(
  from: string,
  to: string,
): Promise<
  ActionResult<{
    ids: string[];
    count: number;
    totalMinutes: number;
    totalCents: number;
  }>
> {
  await requireActiveUser();
  const supabase = await createClient();

  const { data: entries, error } = await supabase
    .from("overtime_entries")
    .select("id, duration_minutes, amount_cents")
    .is("deleted_at", null)
    .gte("work_date", from)
    .lte("work_date", to)
    .order("work_date", { ascending: true });

  if (error) {
    return { ok: false, error: "No se pudieron cargar las jornadas" };
  }

  const { data: paidLinks } = await supabase
    .from("payment_entries")
    .select("overtime_entry_id")
    .is("released_at", null);

  const paid = new Set((paidLinks ?? []).map((p) => p.overtime_entry_id));
  const pending = (entries ?? []).filter((e) => !paid.has(e.id));

  if (pending.length === 0) {
    return {
      ok: false,
      error: "No hay jornadas pendientes en el período seleccionado",
    };
  }

  return {
    ok: true,
    data: {
      ids: pending.map((e) => e.id),
      count: pending.length,
      totalMinutes: pending.reduce((s, e) => s + e.duration_minutes, 0),
      totalCents: pending.reduce((s, e) => s + e.amount_cents, 0),
    },
  };
}
