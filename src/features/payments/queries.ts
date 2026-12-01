import { createClient } from "@/lib/supabase/server";
import {
  endOfMonthISO,
  getTodayLocalDate,
  startOfMonthISO,
} from "@/lib/dates";

export async function getPaymentsDashboard() {
  const supabase = await createClient();
  const today = getTodayLocalDate();
  const from = startOfMonthISO(today);
  const to = endOfMonthISO(today);

  const { data: entries } = await supabase
    .from("overtime_entries")
    .select("id, amount_cents, duration_minutes")
    .is("deleted_at", null);

  const { data: paidLinks } = await supabase
    .from("payment_entries")
    .select("overtime_entry_id")
    .is("released_at", null);

  const paidIds = new Set((paidLinks ?? []).map((l) => l.overtime_entry_id));
  const pendingEntries = (entries ?? []).filter((e) => !paidIds.has(e.id));
  const pendingCents = pendingEntries.reduce((s, e) => s + e.amount_cents, 0);

  const { data: payments } = await supabase
    .from("payments")
    .select("*")
    .order("payment_date", { ascending: false })
    .limit(30);

  const monthReceived = (payments ?? [])
    .filter(
      (p) =>
        p.status === "ACTIVE" &&
        p.payment_date >= from &&
        p.payment_date <= to,
    )
    .reduce((s, p) => s + p.total_amount_cents, 0);

  return {
    pendingCents,
    pendingCount: pendingEntries.length,
    monthReceived,
    payments: payments ?? [],
  };
}

export async function getPendingPaymentTotal() {
  const supabase = await createClient();
  const { data: entries } = await supabase
    .from("overtime_entries")
    .select("id, amount_cents, duration_minutes")
    .is("deleted_at", null);

  const { data: paidLinks } = await supabase
    .from("payment_entries")
    .select("overtime_entry_id")
    .is("released_at", null);

  const paidIds = new Set((paidLinks ?? []).map((l) => l.overtime_entry_id));
  const pendingEntries = (entries ?? []).filter((e) => !paidIds.has(e.id));

  return {
    count: pendingEntries.length,
    totalCents: pendingEntries.reduce((s, e) => s + e.amount_cents, 0),
    totalMinutes: pendingEntries.reduce((s, e) => s + e.duration_minutes, 0),
    ids: pendingEntries.map((e) => e.id),
  };
}

export async function getPaymentsMonthSummary() {
  const supabase = await createClient();
  const today = getTodayLocalDate();
  const from = startOfMonthISO(today);
  const to = endOfMonthISO(today);

  const { data: payments } = await supabase
    .from("payments")
    .select("total_amount_cents, total_duration_minutes, payment_date, status")
    .eq("status", "ACTIVE")
    .gte("payment_date", from)
    .lte("payment_date", to);

  const rows = payments ?? [];
  return {
    count: rows.length,
    receivedCents: rows.reduce((s, p) => s + p.total_amount_cents, 0),
    receivedMinutes: rows.reduce((s, p) => s + p.total_duration_minutes, 0),
  };
}

export async function listPayments(limit = 30) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payments")
    .select("*")
    .order("payment_date", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}
