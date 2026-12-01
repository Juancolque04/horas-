import { createClient } from "@/lib/supabase/server";

export async function getPersonalStatistics() {
  const supabase = await createClient();

  const { data: entries } = await supabase
    .from("overtime_entries")
    .select("id, work_date, duration_minutes, amount_cents, reason")
    .is("deleted_at", null)
    .order("work_date", { ascending: true });

  const { data: payments } = await supabase
    .from("payments")
    .select("payment_date, total_amount_cents, status")
    .eq("status", "ACTIVE");

  const { data: paidLinks } = await supabase
    .from("payment_entries")
    .select("overtime_entry_id")
    .is("released_at", null);

  const paidIds = new Set((paidLinks ?? []).map((l) => l.overtime_entry_id));
  const rows = entries ?? [];

  const byMonth = new Map<
    string,
    { minutes: number; generated: number; count: number }
  >();
  for (const entry of rows) {
    const key = entry.work_date.slice(0, 7);
    const current = byMonth.get(key) ?? { minutes: 0, generated: 0, count: 0 };
    current.minutes += entry.duration_minutes;
    current.generated += entry.amount_cents;
    current.count += 1;
    byMonth.set(key, current);
  }

  const receivedByMonth = new Map<string, number>();
  for (const payment of payments ?? []) {
    const key = payment.payment_date.slice(0, 7);
    receivedByMonth.set(
      key,
      (receivedByMonth.get(key) ?? 0) + payment.total_amount_cents,
    );
  }

  const reasonCounts = new Map<string, number>();
  for (const entry of rows) {
    reasonCounts.set(entry.reason, (reasonCounts.get(entry.reason) ?? 0) + 1);
  }

  const pendingMinutes = rows
    .filter((e) => !paidIds.has(e.id))
    .reduce((s, e) => s + e.duration_minutes, 0);

  const avgDuration =
    rows.length === 0
      ? 0
      : Math.round(
          rows.reduce((s, e) => s + e.duration_minutes, 0) / rows.length,
        );

  const months = [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([month, values]) => ({
      month,
      minutes: values.minutes,
      generated: values.generated,
      received: receivedByMonth.get(month) ?? 0,
      count: values.count,
    }));

  const topReasons = [...reasonCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([reason, count]) => ({ reason, count }));

  return {
    months,
    topReasons,
    pendingMinutes,
    avgDuration,
    totalEntries: rows.length,
  };
}
