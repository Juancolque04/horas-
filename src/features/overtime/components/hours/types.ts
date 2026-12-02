import type { OvertimeListItem } from "@/features/overtime/queries";

export type HoursStatus = "all" | "pending" | "paid";
export type HoursOrder = "asc" | "desc";

export type HoursFilters = {
  from?: string;
  to?: string;
  status: HoursStatus;
  search?: string;
  order: HoursOrder;
  pageSize: number;
};

export type HoursSummary = {
  count: number;
  totalMinutes: number;
  totalCents: number;
  pendingCents: number;
  paidCents: number;
};

export type SelectedEntry = {
  amountCents: number;
  durationMinutes: number;
};

export type CollectDraft = {
  source: "selection" | "period";
  ids: string[];
  count: number;
  totalMinutes: number;
  totalCents: number;
};

export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
export const DEFAULT_PAGE_SIZE = 20;

export type { OvertimeListItem };
