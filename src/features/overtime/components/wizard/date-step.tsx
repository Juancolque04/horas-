"use client";

import { CalendarDays } from "lucide-react";
import {
  addDaysISO,
  formatLongDateDisplay,
  formatMonthShort,
  formatWeekdayShort,
} from "@/lib/dates";
import { cn } from "@/lib/utils";

const DAYS_BACK = 14;

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function relativeDayLabel(workDate: string, today: string) {
  if (workDate === today) return "Hoy";
  if (workDate === addDaysISO(today, -1)) return "Ayer";
  return null;
}

type DateStepProps = {
  today: string;
  value: string;
  onChange: (next: string) => void;
};

export function DateStep({ today, value, onChange }: DateStepProps) {
  const days = Array.from({ length: DAYS_BACK }, (_, i) =>
    addDaysISO(today, -i),
  );
  const inGrid = days.includes(value);
  const relative = relativeDayLabel(value, today);

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-2xl font-semibold tracking-tight">
          ¿Qué día trabajaste?
        </h2>
        <p className="min-h-10 text-sm text-muted-foreground">
          {relative ? <span className="font-medium text-primary">{relative} · </span> : null}
          {capitalize(formatLongDateDisplay(value))}
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label="Últimos días"
        className="grid grid-cols-7 gap-1.5"
      >
        {days.map((iso) => {
          const selected = iso === value;
          const isToday = iso === today;
          const day = Number(iso.slice(8, 10));
          const showMonth = day === 1 || iso === days[days.length - 1];
          return (
            <button
              key={iso}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={capitalize(formatLongDateDisplay(iso))}
              onClick={() => onChange(iso)}
              className={cn(
                "flex h-[4.25rem] min-w-0 flex-col items-center justify-center rounded-xl border text-center transition-colors active:scale-95",
                selected
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-card text-foreground hover:bg-muted",
                !selected && isToday && "border-primary/60",
              )}
            >
              <span
                className={cn(
                  "text-[10px] font-medium uppercase leading-none",
                  selected ? "text-primary-foreground/80" : "text-muted-foreground",
                )}
              >
                {formatWeekdayShort(iso)}
              </span>
              <span className="mt-1 text-lg font-semibold leading-none tabular-nums">
                {day}
              </span>
              <span
                className={cn(
                  "mt-1 h-2.5 text-[9px] uppercase leading-none",
                  selected ? "text-primary-foreground/70" : "text-muted-foreground",
                )}
              >
                {showMonth ? formatMonthShort(iso) : ""}
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative">
        <div
          className={cn(
            "flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-medium",
            inGrid
              ? "border-dashed border-border text-muted-foreground"
              : "border-primary bg-primary/5 text-primary",
          )}
        >
          <CalendarDays className="size-4" aria-hidden />
          {inGrid ? "Elegir otra fecha" : "Fecha elegida: cambiar"}
        </div>
        {/* Input nativo invisible encima: abre el selector del sistema (16px → sin zoom en iOS) */}
        <input
          type="date"
          aria-label="Elegir otra fecha"
          max={today}
          value={value}
          onChange={(e) => {
            const next = e.target.value;
            if (next && next <= today) onChange(next);
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 text-base"
        />
      </div>
    </div>
  );
}
