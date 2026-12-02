"use client";

import { CircleCheck, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import {
  formatDateDisplay,
  formatDuration,
  formatLongDateDisplay,
  formatTimeDisplay,
} from "@/lib/dates";
import { formatCurrencyARS } from "@/lib/money";
import { StatusPill } from "./entry-list";
import type { OvertimeListItem } from "./types";

type EntrySheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: OvertimeListItem | null;
  selected: boolean;
  onToggleSelect: (item: OvertimeListItem) => void;
  onDelete: (item: OvertimeListItem) => void;
  onReverse: (item: OvertimeListItem) => void;
};

export function EntrySheet({
  open,
  onOpenChange,
  item,
  selected,
  onToggleSelect,
  onDelete,
  onReverse,
}: EntrySheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Detalle de la jornada"
      footer={
        item ? (
          item.is_paid ? (
            <Button
              type="button"
              variant="outline"
              className="h-12 w-full rounded-xl text-base"
              onClick={() => onReverse(item)}
            >
              <RotateCcw />
              Revertir cobro
            </Button>
          ) : (
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="h-12 flex-1 rounded-xl text-destructive hover:text-destructive"
                onClick={() => onDelete(item)}
              >
                <Trash2 />
                Eliminar
              </Button>
              <Button
                type="button"
                className="h-12 flex-[1.4] rounded-xl text-base"
                variant={selected ? "secondary" : "default"}
                onClick={() => onToggleSelect(item)}
              >
                <CircleCheck />
                {selected ? "Quitar de selección" : "Seleccionar para cobrar"}
              </Button>
            </div>
          )
        ) : undefined
      }
    >
      {item ? (
        <div className="space-y-5 pt-2">
          <div className="flex items-end justify-between gap-3 rounded-2xl bg-muted/60 p-4">
            <div>
              <p className="text-xs text-muted-foreground">Monto</p>
              <p className="text-3xl font-semibold tabular-nums tracking-tight">
                {formatCurrencyARS(item.amount_cents)}
              </p>
            </div>
            <StatusPill paid={item.is_paid} />
          </div>

          <dl className="divide-y divide-border rounded-2xl border border-border">
            <Row label="Fecha">
              <span className="first-letter:uppercase">
                {formatLongDateDisplay(item.work_date)}
              </span>
            </Row>
            <Row label="Horario">
              <span className="tabular-nums">
                {formatTimeDisplay(item.start_at)} –{" "}
                {formatTimeDisplay(item.end_at)}
              </span>
            </Row>
            <Row label="Duración">{formatDuration(item.duration_minutes)}</Row>
            <Row label="Tarifa por hora">
              <span className="tabular-nums">
                {formatCurrencyARS(item.hourly_rate_snapshot_cents)}
              </span>
            </Row>
            {item.is_paid && item.payment_date ? (
              <Row label="Cobrado el">{formatDateDisplay(item.payment_date)}</Row>
            ) : null}
          </dl>

          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              Motivo
            </p>
            <p className="whitespace-pre-wrap break-words rounded-2xl border border-border p-4 text-[15px] leading-relaxed">
              {item.reason}
            </p>
          </div>
        </div>
      ) : null}
    </Sheet>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-medium">{children}</dd>
    </div>
  );
}
