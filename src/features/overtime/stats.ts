import { createClient } from "@/lib/supabase/server";
import {
  addDaysISO,
  endOfMonthISO,
  formatLocalDateISO,
  getTodayLocalDate,
  parseLocalDate,
  startOfMonthISO,
} from "@/lib/dates";

export type MonthBucket = {
  month: string; // YYYY-MM
  label: string;
  totalMinutes: number;
  totalCents: number;
  pendingCents: number;
  paidCents: number;
  count: number;
};

export async function getPersonalMonthlyStats(months = 6): Promise<MonthBucket[]> {
  const today = getTodayLocalDate();
  const end = endOfMonthISO(today);
  const startDate = parseLocalDate(startOfMonthISO(today));
  startDate.setUTCMonth(startDate.getUTCMonth() - (months - 1));
  const start = formatLocalDateISO(startDate);

  const supabase = await createClient();
  const { data: entries, error } = await supabase
    .from("overtime_entries")
    .select("id, work_date, duration_minutes, amount_cents")
    .is("deleted_at", null)
    .gte("work_date", start)
    .lte("work_date", end)
    .order("work_date", { ascending: true });

  if (error) throw error;

  const ids = (entries ?? []).map((e) => e.id);
  let paid = new Set<string>();
  if (ids.length > 0) {
    const { data: links } = await supabase
      .from("payment_entries")
      .select("overtime_entry_id")
      .in("overtime_entry_id", ids)
      .is("released_at", null);
    paid = new Set((links ?? []).map((l) => l.overtime_entry_id));
  }

  const buckets = new Map<string, MonthBucket>();
  for (let i = 0; i < months; i++) {
    const d = parseLocalDate(start);
    d.setUTCMonth(d.getUTCMonth() + i);
    const iso = formatLocalDateISO(d);
    const key = iso.slice(0, 7);
    const label = new Intl.DateTimeFormat("es-AR", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    }).format(d);
    buckets.set(key, {
      month: key,
      label: label.replace(".", ""),
      totalMinutes: 0,
      totalCents: 0,
      pendingCents: 0,
      paidCents: 0,
      count: 0,
    });
  }

  for (const entry of entries ?? []) {
    const key = entry.work_date.slice(0, 7);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.count += 1;
    bucket.totalMinutes += entry.duration_minutes;
    bucket.totalCents += entry.amount_cents;
    if (paid.has(entry.id)) {
      bucket.paidCents += entry.amount_cents;
    } else {
      bucket.pendingCents += entry.amount_cents;
    }
  }

  return [...buckets.values()];
}

export async function getWeekdayDistribution() {
  const today = getTodayLocalDate();
  const from = addDaysISO(today, -89);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("overtime_entries")
    .select("work_date, duration_minutes")
    .is("deleted_at", null)
    .gte("work_date", from)
    .lte("work_date", today);

  if (error) throw error;

  const labels = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const minutes = Array.from({ length: 7 }, () => 0);

  for (const row of data ?? []) {
    const d = parseLocalDate(row.work_date);
    minutes[d.getUTCDay()]! += row.duration_minutes;
  }

  return labels.map((label, index) => ({
    label,
    minutes: minutes[index] ?? 0,
  }));
}
