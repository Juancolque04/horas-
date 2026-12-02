"use client";

import { useState } from "react";
import { Loader2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { addDaysISO, formatDuration } from "@/lib/dates";
import { formatCurrencyARS } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { CollectDraft } from "./types";

type CollectSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  today: string;
  draft: CollectDraft | null;
  loading: boolean;
  onConfirm: (paymentDate: string) => void;
};

export function CollectSheet({
  open,
  onOpenChange,
  today,
  draft,
  loading,
  onConfirm,
}: CollectSheetProps) {
  const [paymentDate, setPaymentDate] = useState(today);
  const yesterday = addDaysISO(today, -1);
  const dateValid = Boolean(paymentDate) && paymentDate <= today;

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!loading) onOpenChange(next);
      }}
      dismissible={!loading}
      title="Registrar cobro"
      description={
        draft?.source === "period"
          ? "Se cobrarán todas las jornadas pendientes del período."
          : "Se cobrarán las jornadas que seleccionaste."
      }
      footer={
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="h-12 flex-1 rounded-xl"
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            className="h-12 flex-[1.4] rounded-xl text-base"
            disabled={!draft || !dateValid || loading}
            onClick={() => onConfirm(paymentDate)}
          >
            {loading ? <Loader2 className="animate-spin" /> : <Wallet />}
            {loading ? "Registrando…" : "Confirmar cobro"}
          </Button>
        </div>
      }
    >
      {draft ? (
        <div className="space-y-5 pt-2">
          <div className="rounded-2xl bg-primary/10 p-4">
            <p className="text-xs font-medium text-primary">Total a cobrar</p>
            <p className="text-3xl font-semibold tabular-nums tracking-tight text-primary">
              {formatCurrencyARS(draft.totalCents)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {draft.count} {draft.count === 1 ? "jornada" : "jornadas"} ·{" "}
              {formatDuration(draft.totalMinutes)}
            </p>
          </div>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Fecha de cobro</h3>
            <div className="flex flex-wrap gap-2">
              {[
                { label: "Hoy", value: today },
                { label: "Ayer", value: yesterday },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={loading}
                  onClick={() => setPaymentDate(chip.value)}
                  className={cn(
                    "h-10 rounded-full border px-4 text-sm font-medium transition-all active:scale-95",
                    paymentDate === chip.value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card",
                  )}
                >
                  {chip.label}
                </button>
              ))}
            </div>
            <input
              type="date"
              aria-label="Fecha de cobro"
              value={paymentDate}
              max={today}
              disabled={loading}
              onChange={(event) => setPaymentDate(event.target.value)}
              className="h-12 w-full rounded-xl border border-input bg-card px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {!dateValid ? (
              <p role="alert" className="text-sm text-destructive">
                Elegí una fecha válida que no sea futura.
              </p>
            ) : null}
          </section>
        </div>
      ) : null}
    </Sheet>
  );
}
