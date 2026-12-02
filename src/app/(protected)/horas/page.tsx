import type { Metadata } from "next";
import {
  getOvertimeSummary,
  listOvertimeEntries,
  resolveRange,
} from "@/features/overtime/queries";
import { getTodayLocalDate } from "@/lib/dates";
import { overtimeFiltersSchema } from "@/lib/validations/overtime";
import { HorasClient } from "./horas-client";

export const metadata: Metadata = {
  title: "Mis horas",
};

export default async function HorasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const parsed = overtimeFiltersSchema.safeParse({
    from: typeof raw.from === "string" ? raw.from : undefined,
    to: typeof raw.to === "string" ? raw.to : undefined,
    status: typeof raw.status === "string" ? raw.status : "all",
    search: typeof raw.search === "string" ? raw.search : undefined,
    order: typeof raw.order === "string" ? raw.order : "desc",
    page: typeof raw.page === "string" ? raw.page : "1",
    pageSize: typeof raw.pageSize === "string" ? raw.pageSize : "20",
  });

  const filters = parsed.success
    ? parsed.data
    : overtimeFiltersSchema.parse({});

  const range = resolveRange(filters);
  const [list, summary] = await Promise.all([
    listOvertimeEntries(filters),
    getOvertimeSummary(range.from, range.to),
  ]);

  return (
    <HorasClient
      today={getTodayLocalDate()}
      items={list.items}
      total={list.total}
      page={list.page}
      pageSize={list.pageSize}
      from={list.from}
      to={list.to}
      summary={summary}
      filters={{
        from: filters.from,
        to: filters.to,
        status: filters.status,
        search: filters.search,
        order: filters.order,
        pageSize: filters.pageSize,
      }}
    />
  );
}
