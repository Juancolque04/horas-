"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  createPaymentAction,
  previewPendingByRangeAction,
} from "@/features/payments/actions";
import { formatCurrencyARS } from "@/lib/money";
import { formatDuration, getTodayLocalDate } from "@/lib/dates";

export function PaymentRangeForm() {
  const [from, setFrom] = useState(getTodayLocalDate().slice(0, 8) + "01");
  const [to, setTo] = useState(getTodayLocalDate());
  const [paymentDate, setPaymentDate] = useState(getTodayLocalDate());
  const [preview, setPreview] = useState<{
    ids: string[];
    count: number;
    totalMinutes: number;
    totalCents: number;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Registrar cobro por rango</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="from">Desde</Label>
            <Input
              id="from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="to">Hasta</Label>
            <Input
              id="to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="paymentDate">Fecha de cobro</Label>
            <Input
              id="paymentDate"
              type="date"
              value={paymentDate}
              max={getTodayLocalDate()}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => {
              startTransition(async () => {
                const result = await previewPendingByRangeAction(from, to);
                if (!result.ok) {
                  setPreview(null);
                  toast.error(result.error);
                  return;
                }
                setPreview(result.data);
              });
            }}
          >
            Vista previa
          </Button>
          <Button
            type="button"
            disabled={pending || !preview}
            onClick={() => {
              if (!preview) return;
              startTransition(async () => {
                const result = await createPaymentAction({
                  overtimeEntryIds: preview.ids,
                  paymentDate,
                  idempotencyKey: crypto.randomUUID(),
                });
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                toast.success("Cobro registrado");
                setPreview(null);
              });
            }}
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : "Confirmar cobro"}
          </Button>
        </div>

        {preview && (
          <div className="rounded-xl border border-border bg-muted/40 p-3 text-sm">
            <p>{preview.count} jornadas pendientes</p>
            <p>{formatDuration(preview.totalMinutes)}</p>
            <p className="font-semibold">{formatCurrencyARS(preview.totalCents)}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
