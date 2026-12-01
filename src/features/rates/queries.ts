import { createClient } from "@/lib/supabase/server";
import { getTodayLocalDate } from "@/lib/dates";
import type { HourlyRate } from "@/lib/supabase/types";

export async function listHourlyRates(): Promise<HourlyRate[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("hourly_rates")
    .select("*")
    .order("effective_from", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

/** Tarifa vigente para hoy (última con effective_from <= hoy). */
export async function getCurrentRate(
  onDate = getTodayLocalDate(),
): Promise<HourlyRate | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("hourly_rates")
    .select("*")
    .lte("effective_from", onDate)
    .order("effective_from", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function getCurrentRateCents(
  onDate = getTodayLocalDate(),
): Promise<number | null> {
  const rate = await getCurrentRate(onDate);
  return rate?.amount_cents ?? null;
}
