import { createClient } from "@/lib/supabase/server";
import {
  endOfMonthISO,
  getTodayLocalDate,
  startOfMonthISO,
} from "@/lib/dates";
import type { OvertimeFiltersInput } from "@/lib/validations/overtime";

export type OvertimeListItem = {
  id: string;
  work_date: string;
  start_at: string;
  end_at: string;
  duration_minutes: number;
  reason: string;
  hourly_rate_snapshot_cents: number;
  amount_cents: number;
  is_paid: boolean;
  payment_id: string | null;
  payment_date: string | null;
};

export function resolveRange(filters: Partial<OvertimeFiltersInput>) {
  const today = getTodayLocalDate();
  if (filters.from && filters.to) {
    return { from: filters.from, to: filters.to };
  }
  return {
    from: startOfMonthISO(today),
    to: endOfMonthISO(today),
  };
}

async function getActivePaidIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  entryIds?: string[],
) {
  let query = supabase
    .from("payment_entries")
    .select("overtime_entry_id, payment_id, payments(id, payment_date, status)")
    .is("released_at", null);

  if (entryIds && entryIds.length > 0) {
    query = query.in("overtime_entry_id", entryIds);
  }

  const { data: links } = await query;
  const paidMap = new Map<
    string,
    { payment_id: string; payment_date: string }
  >();

  for (const link of links ?? []) {
    const payment = link.payments as unknown as {
      id: string;
      payment_date: string;
      status: string;
    } | null;
    if (payment && payment.status === "ACTIVE") {
      paidMap.set(link.overtime_entry_id, {
        payment_id: payment.id,
        payment_date: payment.payment_date,
      });
    }
  }

  return paidMap;
}

export async function listOvertimeEntries(
  filters: Partial<OvertimeFiltersInput> = {},
) {
  const supabase = await createClient();
  const { from, to } = resolveRange(filters);
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 20;
  const fromIdx = (page - 1) * pageSize;
  const toIdx = fromIdx + pageSize - 1;

  // Traer ids pagos activos del usuario (RLS) para filtrar antes de paginar.
  const paidMapAll = await getActivePaidIds(supabase);
  const paidIds = [...paidMapAll.keys()];

  let query = supabase
    .from("overtime_entries")
    .select(
      "id, work_date, start_at, end_at, duration_minutes, reason, hourly_rate_snapshot_cents, amount_cents",
      { count: "exact" },
    )
    .is("deleted_at", null)
    .gte("work_date", from)
    .lte("work_date", to)
    .order("start_at", { ascending: filters.order === "asc" });

  if (filters.search) {
    query = query.ilike("reason", `%${filters.search}%`);
  }

  if (filters.status === "pending") {
    if (paidIds.length > 0) {
      query = query.not("id", "in", `(${paidIds.join(",")})`);
    }
  } else if (filters.status === "paid") {
    if (paidIds.length === 0) {
      return { items: [], total: 0, page, pageSize, from, to };
    }
    query = query.in("id", paidIds);
  }

  const { data, error, count } = await query.range(fromIdx, toIdx);
  if (error) throw error;

  const items: OvertimeListItem[] = (data ?? []).map((e) => {
    const paid = paidMapAll.get(e.id);
    return {
      ...e,
      is_paid: Boolean(paid),
      payment_id: paid?.payment_id ?? null,
      payment_date: paid?.payment_date ?? null,
    };
  });

  return {
    items,
    total: count ?? items.length,
    page,
    pageSize,
    from,
    to,
  };
}

export async function getOvertimeSummary(from: string, to: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("overtime_entries")
    .select("id, duration_minutes, amount_cents")
    .is("deleted_at", null)
    .gte("work_date", from)
    .lte("work_date", to);

  if (error) throw error;

  const rows = data ?? [];
  const paidMap = await getActivePaidIds(
    supabase,
    rows.map((r) => r.id),
  );

  let pendingCents = 0;
  let paidCents = 0;
  let totalMinutes = 0;

  for (const row of rows) {
    totalMinutes += row.duration_minutes;
    if (paidMap.has(row.id)) paidCents += row.amount_cents;
    else pendingCents += row.amount_cents;
  }

  return {
    count: rows.length,
    totalMinutes,
    totalCents: pendingCents + paidCents,
    pendingCents,
    paidCents,
  };
}

export async function getRecentOvertime(limit = 5) {
  const result = await listOvertimeEntries({
    page: 1,
    pageSize: limit,
    order: "desc",
  });
  return result.items;
}
