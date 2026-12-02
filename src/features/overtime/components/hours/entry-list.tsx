"use client";

import { Check, ChevronRight, Circle, CircleCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatDuration,
  formatShortDateDisplay,
  formatTimeDisplay,
} from "@/lib/dates";
import { formatCurrencyARS } from "@/lib/money";
import { cn } from "@/lib/utils";
import { relativeDayLabel } from "../wizard/date-step";
import type { OvertimeListItem, SelectedEntry } from "./types";

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

type Group = {
  date: string;
  items: OvertimeListItem[];
  totalCents: number;
};

function groupByDate(items: OvertimeListItem[]): Group[] {
  const groups: Group[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.date === item.work_date) {
      last.items.push(item);
      last.totalCents += item.amount_cents;
    } else {
      groups.push({
        date: item.work_date,
        items: [item],
        totalCents: item.amount_cents,
      });
    }
  }
  return groups;
}

type EntryListProps = {
  items: OvertimeListItem[];
  today: string;
  selected: Map<string, SelectedEntry>;
  onToggle: (item: OvertimeListItem) => void;
  onOpen: (item: OvertimeListItem) => void;
};

export function EntryList({
  items,
  today,
  selected,
  onToggle,
  onOpen,
}: EntryListProps) {
  const groups = groupByDate(items);

  return (
    <div className="space-y-5">
      {groups.map((group) => {
        const label =
          relativeDayLabel(group.date, today) ??
          capitalize(formatShortDateDisplay(group.date));
        return (
          <section key={group.date} aria-label={label}>
            <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
              <h3 className="text-sm font-semibold">{label}</h3>
              <p className="text-xs tabular-nums text-muted-foreground">
                {formatCurrencyARS(group.totalCents)}
              </p>
            </div>
            <ul className="space-y-2">
              {group.items.map((item) => (
                <EntryRow
                  key={item.id}
                  item={item}
                  checked={selected.has(item.id)}
                  onToggle={() => onToggle(item)}
                  onOpen={() => onOpen(item)}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

type EntryRowProps = {
  item: OvertimeListItem;
  checked: boolean;
  onToggle: () => void;
  onOpen: () => void;
};

function EntryRow({ item, checked, onToggle, onOpen }: EntryRowProps) {
  const paid = item.is_paid;

  return (
    <li
      className={cn(
        "flex items-stretch overflow-hidden rounded-2xl border bg-card transition-colors",
        checked ? "border-primary/60 bg-primary/5" : "border-border",
      )}
    >
      {paid ? (
        <div
          aria-hidden
          className="flex w-12 shrink-0 items-center justify-center text-success"
        >
          <CircleCheck className="size-5" />
        </div>
      ) : (
        <button
          type="button"
          role="checkbox"
          aria-checked={checked}
          aria-label={checked ? "Quitar de la selección" : "Seleccionar para cobrar"}
          onClick={onToggle}
          className="flex w-12 shrink-0 items-center justify-center text-muted-foreground transition-transform active:scale-90"
        >
          {checked ? (
            <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Check className="size-4" strokeWidth={3} />
            </span>
          ) : (
            <Circle className="size-6" strokeWidth={1.75} />
          )}
        </button>
      )}

      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 items-center gap-3 py-3 pr-3 text-left active:bg-accent/60"
      >
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold tabular-nums leading-tight">
            {formatTimeDisplay(item.start_at)} – {formatTimeDisplay(item.end_at)}{" "}
            <span className="ml-1 text-xs font-normal text-muted-foreground">
              {formatDuration(item.duration_minutes)}
            </span>
          </p>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {item.reason}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <p className="text-[15px] font-semibold tabular-nums">
            {formatCurrencyARS(item.amount_cents)}
          </p>
          <StatusPill paid={paid} />
        </div>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
      </button>
    </li>
  );
}

export function StatusPill({ paid }: { paid: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
        paid ? "bg-success/10 text-success" : "bg-warning/10 text-warning",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          paid ? "bg-success" : "bg-warning",
        )}
      />
      {paid ? "Cobrado" : "Pendiente"}
    </span>
  );
}

export function EntryListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-5" aria-busy="true">
      <span className="sr-only">Cargando jornadas…</span>
      <div>
        <div className="mb-2 flex items-center justify-between px-1">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-3 w-16" />
        </div>
        <div className="space-y-2">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3"
            >
              <Skeleton className="size-6 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-3/4" />
              </div>
              <div className="flex flex-col items-end gap-2">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-14 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
