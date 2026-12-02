"use client";

import { ChevronLeft, ChevronRight, Loader2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  addDaysISO,
  endOfMonthISO,
  formatDateDisplay,
  formatDuration,
  formatMonthYear,
  startOfMonthISO,
} from "@/lib/dates";
import { formatCurrencyARS } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { HoursSummary } from "./types";

type PeriodNavProps = {
  from: string;
  to: string;
  today: string;
  disabled?: boolean;
  onChange: (range: { from: string; to: string }) => void;
};

export function PeriodNav({
  from,
  to,
  today,
  disabled,
  onChange,
}: PeriodNavProps) {
  const isFullMonth =
    from === startOfMonthISO(from) && to === endOfMonthISO(from);
  const nextStart = addDaysISO(to, 1);
  const canGoNext = isFullMonth && nextStart <= today;

  function go(direction: -1 | 1) {
    const anchor = direction === -1 ? addDaysISO(from, -1) : nextStart;
    onChange({ from: startOfMonthISO(anchor), to: endOfMonthISO(anchor) });
  }

  return (
    <div className="flex items-center gap-1 rounded-2xl border border-border bg-card p-1.5">
      <button
        type="button"
        aria-label="Mes anterior"
        disabled={disabled || !isFullMonth}
        onClick={() => go(-1)}
        className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-all hover:bg-accent active:scale-90 disabled:opacity-35"
      >
        <ChevronLeft className="size-5" />
      </button>

      <div className="min-w-0 flex-1 text-center">
        {isFullMonth ? (
          <p className="truncate text-base font-semibold">
            {formatMonthYear(from)}
          </p>
        ) : (
          <>
            <p className="truncate text-base font-semibold tabular-nums">
              {formatDateDisplay(from)} – {formatDateDisplay(to)}
            </p>
            <p className="text-xs text-muted-foreground">Rango personalizado</p>
          </>
        )}
      </div>

      <button
        type="button"
        aria-label="Mes siguiente"
        disabled={disabled || !canGoNext}
        onClick={() => go(1)}
        className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-all hover:bg-accent active:scale-90 disabled:opacity-35"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  );
}

type SummaryCardProps = {
  summary: HoursSummary;
  loading: boolean;
  collecting: boolean;
  onCollectPeriod: () => void;
};

export function SummaryCard({
  summary,
  loading,
  collecting,
  onCollectPeriod,
}: SummaryCardProps) {
  const hasPending = summary.pendingCents > 0;

  return (
    <section
      aria-label="Resumen del período"
      aria-busy={loading}
      className="rounded-2xl border border-border bg-card p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">
            Pendiente de cobro
          </p>
          {loading ? (
            <Skeleton className="mt-1.5 h-9 w-40" />
          ) : (
            <p
              className={cn(
                "mt-0.5 text-3xl font-semibold tabular-nums tracking-tight",
                hasPending ? "text-primary" : "text-foreground",
              )}
            >
              {formatCurrencyARS(summary.pendingCents)}
            </p>
          )}
        </div>
        <Button
          type="button"
          size="sm"
          className="h-10 shrink-0 rounded-xl px-3.5 text-sm"
          disabled={loading || collecting || !hasPending}
          onClick={onCollectPeriod}
        >
          {collecting ? (
            <Loader2 className="animate-spin" />
          ) : (
            <Wallet />
          )}
          Cobrar período
        </Button>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3">
        <Stat label="Jornadas" loading={loading}>
          {summary.count}
        </Stat>
        <Stat label="Tiempo" loading={loading}>
          {formatDuration(summary.totalMinutes)}
        </Stat>
        <Stat label="Total" loading={loading}>
          {formatCurrencyARS(summary.totalCents)}
        </Stat>
      </dl>
    </section>
  );
}

function Stat({
  label,
  loading,
  children,
}: {
  label: string;
  loading: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums">
        {loading ? <Skeleton className="h-5 w-14" /> : children}
      </dd>
    </div>
  );
}
