"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireActiveUser } from "@/lib/auth/session";
import { overtimeEntrySchema } from "@/lib/validations/overtime";
import { buildStartEnd, getTodayLocalDate } from "@/lib/dates";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

async function guard() {
  const { profile } = await requireActiveUser();
  return profile;
}

export async function createOvertimeEntryAction(
  raw: unknown,
): Promise<ActionResult<{ id: string }>> {
  await guard();
  const parsed = overtimeEntrySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const { workDate, startTime, endTime, reason, idempotencyKey } = parsed.data;
  const today = getTodayLocalDate();
  if (workDate > today) {
    return { ok: false, error: "No podés registrar jornadas futuras" };
  }

  let startAt: Date;
  let endAt: Date;
  try {
    ({ startAt, endAt } = buildStartEnd(workDate, startTime, endTime));
  } catch {
    return { ok: false, error: "El horario de la jornada no es válido" };
  }

  if (endAt.getTime() > Date.now()) {
    return { ok: false, error: "La jornada todavía no finalizó" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_overtime_entry", {
    p_work_date: workDate,
    p_start_at: startAt.toISOString(),
    p_end_at: endAt.toISOString(),
    p_reason: reason,
    p_idempotency_key: idempotencyKey,
  });

  if (error) {
    if (error.message.includes("overlap") || error.code === "23P01") {
      return { ok: false, error: "Ya existe una jornada en ese horario" };
    }
    if (error.message.includes("NO_RATE") || error.message.includes("tarifa")) {
      return {
        ok: false,
        error: "No tenés una tarifa configurada para esa fecha",
      };
    }
    if (error.message.includes("idempotency") || error.code === "23505") {
      return { ok: false, error: "Este registro ya fue guardado" };
    }
    console.error("create_overtime_entry", error.code);
    return { ok: false, error: "No se pudo guardar el registro. Intenta nuevamente." };
  }

  revalidatePath("/inicio");
  revalidatePath("/horas");
  revalidatePath("/estadisticas");

  const row = Array.isArray(data) ? data[0] : data;
  return { ok: true, data: { id: (row as { id: string }).id } };
}

export async function updateOvertimeEntryAction(
  id: string,
  raw: unknown,
): Promise<ActionResult> {
  await guard();
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Registro inválido" };
  }
  const parsed = overtimeEntrySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const { workDate, startTime, endTime, reason } = parsed.data;
  const today = getTodayLocalDate();
  if (workDate > today) {
    return { ok: false, error: "No podés registrar jornadas futuras" };
  }

  let startAt: Date;
  let endAt: Date;
  try {
    ({ startAt, endAt } = buildStartEnd(workDate, startTime, endTime));
  } catch {
    return { ok: false, error: "El horario de la jornada no es válido" };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_overtime_entry", {
    p_id: id,
    p_work_date: workDate,
    p_start_at: startAt.toISOString(),
    p_end_at: endAt.toISOString(),
    p_reason: reason,
  });

  if (error) {
    if (error.message.includes("PAID") || error.message.includes("cobrad")) {
      return { ok: false, error: "Esta jornada ya fue cobrada" };
    }
    if (error.message.includes("overlap") || error.code === "23P01") {
      return { ok: false, error: "Ya existe una jornada en ese horario" };
    }
    console.error("update_overtime_entry", error.code);
    return { ok: false, error: "No se pudo actualizar el registro. Intenta nuevamente." };
  }

  revalidatePath("/inicio");
  revalidatePath("/horas");
  revalidatePath("/estadisticas");
  return { ok: true, data: undefined };
}

export async function deleteOvertimeEntryAction(
  id: string,
): Promise<ActionResult> {
  await guard();
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Registro inválido" };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("soft_delete_overtime_entry", {
    p_id: id,
  });

  if (error) {
    if (error.message.includes("PAID") || error.message.includes("cobrad")) {
      return {
        ok: false,
        error: "No se puede eliminar una jornada cobrada sin revertir el cobro",
      };
    }
    console.error("soft_delete_overtime_entry", error.code);
    return { ok: false, error: "No se pudo eliminar el registro. Intenta nuevamente." };
  }

  revalidatePath("/inicio");
  revalidatePath("/horas");
  revalidatePath("/estadisticas");
  return { ok: true, data: undefined };
}

export async function getReasonSuggestionsAction(): Promise<string[]> {
  await guard();
  const supabase = await createClient();
  const { data } = await supabase
    .from("overtime_entries")
    .select("reason")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(50);

  if (!data) return [];

  const counts = new Map<string, { count: number; lastIndex: number }>();
  data.forEach((row, index) => {
    const reason = row.reason.trim();
    const prev = counts.get(reason);
    if (prev) {
      prev.count += 1;
    } else {
      counts.set(reason, { count: 1, lastIndex: index });
    }
  });

  return [...counts.entries()]
    .sort((a, b) => {
      if (b[1].count !== a[1].count) return b[1].count - a[1].count;
      return a[1].lastIndex - b[1].lastIndex;
    })
    .slice(0, 8)
    .map(([reason]) => reason);
}
