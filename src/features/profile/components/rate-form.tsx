"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/currency-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createHourlyRateAction } from "@/features/rates/actions";
import { getTodayLocalDate } from "@/lib/dates";
import { parsePesosInput } from "@/lib/money";

export function RateForm() {
  const [pending, startTransition] = useTransition();
  const [amountDisplay, setAmountDisplay] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(getTodayLocalDate());

  return (
    <form
      className="grid gap-3 md:grid-cols-[1fr_1fr_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        const amountPesos = parsePesosInput(amountDisplay);
        if (amountPesos == null || amountPesos <= 0) {
          toast.error("Ingresá un importe válido");
          return;
        }
        startTransition(async () => {
          const result = await createHourlyRateAction({
            amountPesos,
            effectiveFrom,
          });
          if (!result.ok) toast.error(result.error);
          else {
            toast.success("Tarifa actualizada");
            setAmountDisplay("");
          }
        });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="amount">Nuevo valor</Label>
        <CurrencyInput
          id="amount"
          value={amountDisplay}
          onValueChange={(display) => setAmountDisplay(display)}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="effectiveFrom">Vigente desde</Label>
        <Input
          id="effectiveFrom"
          type="date"
          value={effectiveFrom}
          onChange={(e) => setEffectiveFrom(e.target.value)}
          required
        />
      </div>
      <div className="flex items-end">
        <Button type="submit" disabled={pending} className="w-full">
          Guardar
        </Button>
      </div>
    </form>
  );
}
