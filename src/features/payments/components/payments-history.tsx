"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { Payment } from "@/lib/supabase/types";
import { reversePaymentAction } from "@/features/payments/actions";
import { formatCurrencyARS } from "@/lib/money";
import { formatDateDisplay, formatDuration } from "@/lib/dates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function PaymentsHistory({ payments }: { payments: Payment[] }) {
  const [pending, startTransition] = useTransition();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Historial de cobros</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Todavía no registraste cobros.
          </p>
        ) : (
          payments.map((payment) => (
            <div
              key={payment.id}
              className="flex flex-col gap-2 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium">
                    {formatDateDisplay(payment.payment_date)}
                  </p>
                  <Badge
                    variant={
                      payment.status === "ACTIVE" ? "secondary" : "outline"
                    }
                  >
                    {payment.status === "ACTIVE" ? "Activo" : "Revertido"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {formatDuration(payment.total_duration_minutes)} ·{" "}
                  {formatCurrencyARS(payment.total_amount_cents)}
                </p>
                {payment.notes ? (
                  <p className="text-sm text-muted-foreground">{payment.notes}</p>
                ) : null}
              </div>
              {payment.status === "ACTIVE" && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() => {
                    const reason = window.prompt(
                      "Motivo de la reversión",
                      "Error de carga",
                    );
                    if (!reason || reason.trim().length < 3) return;
                    startTransition(async () => {
                      const result = await reversePaymentAction({
                        paymentId: payment.id,
                        reversalReason: reason.trim(),
                      });
                      if (!result.ok) toast.error(result.error);
                      else toast.success("Cobro revertido");
                    });
                  }}
                >
                  Revertir
                </Button>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
