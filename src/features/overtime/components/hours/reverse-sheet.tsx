"use client";

import { useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { formatCurrencyARS } from "@/lib/money";
import type { OvertimeListItem } from "./types";

const MIN_REASON_LENGTH = 3;

type ReverseSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: OvertimeListItem | null;
  loading: boolean;
  onConfirm: (reason: string) => void;
};

export function ReverseSheet({
  open,
  onOpenChange,
  item,
  loading,
  onConfirm,
}: ReverseSheetProps) {
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  const valid = trimmed.length >= MIN_REASON_LENGTH;

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!loading) onOpenChange(next);
      }}
      dismissible={false}
      title="Revertir cobro"
      description="Las jornadas del cobro vuelven a quedar pendientes."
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
            variant="destructive"
            className="h-12 flex-[1.4] rounded-xl text-base"
            disabled={!valid || loading}
            onClick={() => onConfirm(trimmed)}
          >
            {loading ? <Loader2 className="animate-spin" /> : <RotateCcw />}
            {loading ? "Revirtiendo…" : "Revertir cobro"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 pt-2">
        {item ? (
          <div className="flex items-center justify-between rounded-2xl bg-muted/60 p-4">
            <span className="text-sm text-muted-foreground">Jornada</span>
            <span className="text-lg font-semibold tabular-nums">
              {formatCurrencyARS(item.amount_cents)}
            </span>
          </div>
        ) : null}

        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">Motivo de la reversión</span>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={3}
            maxLength={300}
            disabled={loading}
            placeholder="Ej.: me equivoqué de fecha de cobro"
            className="w-full resize-none rounded-xl border border-input bg-card p-3 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
          <span className="block text-xs text-muted-foreground">
            Mínimo {MIN_REASON_LENGTH} caracteres.
          </span>
        </label>
      </div>
    </Sheet>
  );
}
