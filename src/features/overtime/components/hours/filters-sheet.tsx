"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import {
  addDaysISO,
  endOfMonthISO,
  startOfMonthISO,
} from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  type HoursOrder,
} from "./types";

const ORDER_OPTIONS = [
  { value: "desc", label: "Más recientes" },
  { value: "asc", label: "Más antiguas" },
] as const;

const PAGE_SIZE_SEGMENTS = PAGE_SIZE_OPTIONS.map((size) => ({
  value: String(size),
  label: String(size),
}));

type Range = { from: string; to: string };

export type AppliedFilters = Range & {
  order: HoursOrder;
  pageSize: number;
};

type FiltersSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  today: string;
  applied: AppliedFilters;
  loading: boolean;
  onApply: (next: AppliedFilters) => void;
};

function buildPresets(today: string) {
  const previousMonthAnchor = addDaysISO(startOfMonthISO(today), -1);
  return [
    {
      id: "this-month",
      label: "Este mes",
      range: { from: startOfMonthISO(today), to: endOfMonthISO(today) },
    },
    {
      id: "prev-month",
      label: "Mes anterior",
      range: {
        from: startOfMonthISO(previousMonthAnchor),
        to: endOfMonthISO(previousMonthAnchor),
      },
    },
    {
      id: "last-7",
      label: "Últimos 7 días",
      range: { from: addDaysISO(today, -6), to: today },
    },
    {
      id: "last-30",
      label: "Últimos 30 días",
      range: { from: addDaysISO(today, -29), to: today },
    },
  ];
}

export function FiltersSheet({
  open,
  onOpenChange,
  today,
  applied,
  loading,
  onApply,
}: FiltersSheetProps) {
  const [from, setFrom] = useState(applied.from);
  const [to, setTo] = useState(applied.to);
  const [order, setOrder] = useState<HoursOrder>(applied.order);
  const [pageSize, setPageSize] = useState(String(applied.pageSize));

  const presets = buildPresets(today);
  const rangeValid = Boolean(from && to && from <= to);

  function reset() {
    const month = presets[0].range;
    setFrom(month.from);
    setTo(month.to);
    setOrder("desc");
    setPageSize(String(DEFAULT_PAGE_SIZE));
  }

  function handleApply() {
    if (!rangeValid) return;
    onApply({ from, to, order, pageSize: Number(pageSize) });
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Filtros"
      description="Elegí el período y cómo ver tus jornadas."
      footer={
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="h-12 flex-1 rounded-xl"
            disabled={loading}
            onClick={reset}
          >
            Restablecer
          </Button>
          <Button
            type="button"
            className="h-12 flex-[1.4] rounded-xl text-base"
            disabled={!rangeValid || loading}
            onClick={handleApply}
          >
            {loading ? <Loader2 className="animate-spin" /> : null}
            Aplicar
          </Button>
        </div>
      }
    >
      <div className="space-y-6 pt-2">
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Período</h3>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => {
              const active =
                from === preset.range.from && to === preset.range.to;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setFrom(preset.range.from);
                    setTo(preset.range.to);
                  }}
                  className={cn(
                    "h-10 rounded-full border px-4 text-sm font-medium transition-all active:scale-95",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground",
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Desde
              </span>
              <input
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => setFrom(event.target.value)}
                className="h-12 w-full min-w-0 rounded-xl border border-input bg-card px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Hasta
              </span>
              <input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => setTo(event.target.value)}
                className="h-12 w-full min-w-0 rounded-xl border border-input bg-card px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          </div>
          {!rangeValid ? (
            <p role="alert" className="text-sm text-destructive">
              La fecha &quot;Desde&quot; no puede ser posterior a &quot;Hasta&quot;.
            </p>
          ) : null}
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Orden</h3>
          <SegmentedControl
            ariaLabel="Orden de las jornadas"
            options={ORDER_OPTIONS}
            value={order}
            onChange={setOrder}
          />
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Jornadas por página</h3>
          <SegmentedControl
            ariaLabel="Jornadas por página"
            options={PAGE_SIZE_SEGMENTS}
            value={pageSize}
            onChange={setPageSize}
          />
        </section>
      </div>
    </Sheet>
  );
}
