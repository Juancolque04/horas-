"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/currency-input";
import { Label } from "@/components/ui/label";
import {
  completeOnboardingAction,
  saveInitialRateAction,
} from "@/features/onboarding/actions";
import { getTodayLocalDate } from "@/lib/dates";
import { parsePesosInput } from "@/lib/money";

export function RateOnboardingForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [amountDisplay, setAmountDisplay] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const amountPesos = parsePesosInput(amountDisplay);
        setError("");
        if (amountPesos == null || amountPesos <= 0) {
          setError("Ingresá un importe válido");
          return;
        }
        startTransition(async () => {
          const saved = await saveInitialRateAction({
            amountPesos,
            effectiveFrom: getTodayLocalDate(),
          });
          if (!saved.ok) {
            setError(saved.error);
            return;
          }
          const done = await completeOnboardingAction();
          if (done && !done.ok) {
            setError(done.error);
            return;
          }
          router.refresh();
        });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="amountPesos">Pesos por hora extra</Label>
        <CurrencyInput
          id="amountPesos"
          value={amountDisplay}
          onValueChange={(display) => setAmountDisplay(display)}
          required
          disabled={pending}
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          "Finalizar y entrar"
        )}
      </Button>
    </form>
  );
}
