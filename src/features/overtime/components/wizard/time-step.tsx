"use client";

import { useState } from "react";
import { AlertCircle, ArrowRight, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

type Field = "start" | "end";
type Phase = "hour" | "minute";

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
const QUICK_HOURS = [1, 2, 3, 4] as const;

const pad = (n: number) => String(n).padStart(2, "0");

function parse(value: string) {
  const [h, m] = value.split(":").map(Number);
  return { h: h ?? 0, m: m ?? 0 };
}

function shiftMinutes(value: string, delta: number) {
  const { h, m } = parse(value);
  const total = (((h * 60 + m + delta) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

type TimeStepProps = {
  start: string;
  end: string;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
  durationMinutes: number;
  durationLabel: string;
  crosses: boolean;
  error: string | null;
};

export function TimeStep({
  start,
  end,
  onStartChange,
  onEndChange,
  durationMinutes,
  durationLabel,
  crosses,
  error,
}: TimeStepProps) {
  const [field, setField] = useState<Field>("start");
  const [phase, setPhase] = useState<Phase>("hour");
  const [endTouched, setEndTouched] = useState(false);

  const value = field === "start" ? start : end;
  const current = parse(value);
  const setValue = field === "start" ? onStartChange : onEndChange;

  function activate(next: Field, nextPhase: Phase) {
    setField(next);
    setPhase(nextPhase);
  }

  function pickHour(h: number) {
    setValue(`${pad(h)}:${pad(current.m)}`);
    if (field === "end") setEndTouched(true);
    setPhase("minute");
  }

  function pickMinute(m: number) {
    setValue(`${pad(current.h)}:${pad(m)}`);
    if (field === "start" && !endTouched) {
      // Flujo natural: terminada la entrada, pasamos a la salida.
      activate("end", "hour");
    } else if (field === "end") {
      setEndTouched(true);
    }
  }

  function applyQuickDuration(hours: number) {
    onEndChange(shiftMinutes(start, hours * 60));
    setEndTouched(true);
    activate("end", "hour");
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight">
        ¿En qué horario trabajaste?
      </h2>

      <div className="grid grid-cols-2 gap-3">
        <TimeCard
          label="Entrada"
          value={start}
          active={field === "start"}
          activePhase={phase}
          onSelect={(p) => activate("start", p)}
        />
        <TimeCard
          label="Salida"
          value={end}
          active={field === "end"}
          activePhase={phase}
          onSelect={(p) => activate("end", p)}
        />
      </div>

      <div
        className={cn(
          "flex min-h-[3.25rem] items-center gap-3 rounded-xl border px-3.5 py-2 text-sm",
          error
            ? "border-destructive/40 bg-destructive/10 text-destructive"
            : "border-border bg-muted/40",
        )}
        role={error ? "alert" : undefined}
      >
        {error ? (
          <>
            <AlertCircle className="size-4 shrink-0" aria-hidden />
            <span className="leading-snug">{error}</span>
          </>
        ) : (
          <>
            <ArrowRight
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
            <div className="min-w-0">
              <p>
                Duración:{" "}
                <span className="font-semibold">{durationLabel}</span>
              </p>
              {crosses ? (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-warning">
                  <Moon className="size-3" aria-hidden />
                  Termina al día siguiente
                </p>
              ) : null}
            </div>
          </>
        )}
      </div>

      <div
        className="min-h-[14.5rem] rounded-2xl border border-border bg-card p-3"
        aria-live="polite"
      >
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          {field === "start" ? "Entrada" : "Salida"} ·{" "}
          {phase === "hour" ? "Elegí la hora" : "Elegí los minutos"}
        </p>

        {phase === "hour" ? (
          <div className="grid grid-cols-6 gap-1.5">
            {HOURS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => pickHour(h)}
                aria-pressed={h === current.h}
                className={cn(
                  "h-10 rounded-xl text-base font-medium tabular-nums transition-colors active:scale-95",
                  h === current.h
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted/60 text-foreground hover:bg-muted",
                )}
              >
                {pad(h)}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-6 gap-1.5">
              {MINUTES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => pickMinute(m)}
                  aria-pressed={m === current.m}
                  className={cn(
                    "h-10 rounded-xl text-base font-medium tabular-nums transition-colors active:scale-95",
                    m === current.m
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-muted/60 text-foreground hover:bg-muted",
                  )}
                >
                  {pad(m)}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setValue(shiftMinutes(value, -1))}
                className="h-11 flex-1 rounded-xl border border-border text-sm font-medium transition-colors hover:bg-muted active:scale-95"
              >
                −1 min
              </button>
              <button
                type="button"
                onClick={() => setPhase("hour")}
                className="h-11 flex-1 rounded-xl border border-border text-sm font-medium text-muted-foreground transition-colors hover:bg-muted active:scale-95"
              >
                Cambiar hora
              </button>
              <button
                type="button"
                onClick={() => setValue(shiftMinutes(value, 1))}
                className="h-11 flex-1 rounded-xl border border-border text-sm font-medium transition-colors hover:bg-muted active:scale-95"
              >
                +1 min
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">
          Duración rápida desde la entrada
        </p>
        <div className="grid grid-cols-4 gap-2">
          {QUICK_HOURS.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => applyQuickDuration(h)}
              aria-pressed={durationMinutes === h * 60}
              className={cn(
                "h-11 rounded-xl border text-sm font-medium transition-colors active:scale-95",
                durationMinutes === h * 60
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card hover:bg-muted",
              )}
            >
              {h} h
            </button>
          ))}
        </div>
      </div>

    </div>
  );
}

function TimeCard({
  label,
  value,
  active,
  activePhase,
  onSelect,
}: {
  label: string;
  value: string;
  active: boolean;
  activePhase: Phase;
  onSelect: (phase: Phase) => void;
}) {
  const { h, m } = parse(value);

  const part = (phase: Phase, text: string) => (
    <button
      type="button"
      onClick={() => onSelect(phase)}
      aria-label={`${label}: ${phase === "hour" ? "hora" : "minutos"} ${text}`}
      className={cn(
        "rounded-lg px-1.5 py-0.5 transition-colors",
        active && activePhase === phase
          ? "bg-primary text-primary-foreground"
          : "hover:bg-muted",
      )}
    >
      {text}
    </button>
  );

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "min-w-0 rounded-2xl border p-3 transition-colors",
        active
          ? "border-primary bg-primary/5 ring-1 ring-primary"
          : "border-border bg-card",
      )}
    >
      <p
        className={cn(
          "text-xs font-medium",
          active ? "text-primary" : "text-muted-foreground",
        )}
      >
        {label}
      </p>
      <div className="mt-1 flex items-center text-[1.75rem] font-semibold leading-tight tabular-nums">
        {part("hour", pad(h))}
        <span aria-hidden className="px-0.5 text-muted-foreground">
          :
        </span>
        {part("minute", pad(m))}
      </div>
    </div>
  );
}
