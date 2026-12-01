"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/currency-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  completeOnboardingAction,
  saveInitialRateAction,
} from "@/features/onboarding/actions";
import { getTodayLocalDate } from "@/lib/dates";
import { parsePesosInput } from "@/lib/money";

type InitialRateFormProps = {
  alreadyHasRate?: boolean;
};

export function InitialRateForm({ alreadyHasRate = false }: InitialRateFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [amountDisplay, setAmountDisplay] = useState("");
  const [pending, startTransition] = useTransition();
  const today = getTodayLocalDate();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const amountPesos = parsePesosInput(amountDisplay);
    const effectiveFrom = String(fd.get("effectiveFrom") ?? today);

    if (!alreadyHasRate && (amountPesos == null || amountPesos <= 0)) {
      setError("Ingresá un importe válido");
      return;
    }

    startTransition(async () => {
      if (!alreadyHasRate && amountPesos != null) {
        const save = await saveInitialRateAction({
          amountPesos,
          effectiveFrom,
        });
        if (!save.ok) {
          setError(save.error);
          return;
        }
      }

      const done = await completeOnboardingAction();
      if (!done.ok) {
        setError(done.error);
        return;
      }
      router.replace(done.data.redirectTo);
      router.refresh();
    });
  }

  if (alreadyHasRate) {
    return (
      <div className="space-y-5">
        <p className="text-sm text-muted-foreground">
          Ya tenés una tarifa cargada. Podés terminar la configuración.
        </p>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              const done = await completeOnboardingAction();
              if (!done.ok) {
                setError(done.error);
                return;
              }
              router.replace(done.data.redirectTo);
              router.refresh();
            });
          }}
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Finalizando…
            </>
          ) : (
            "Ir al inicio"
          )}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Indicá cuánto cobrás por hora de extra. Después vas a poder agregar
        más tarifas con distintas fechas de vigencia.
      </p>

      <div className="space-y-2">
        <Label htmlFor="amountPesos">Tarifa horaria (ARS)</Label>
        <CurrencyInput
          id="amountPesos"
          value={amountDisplay}
          onValueChange={(display) => setAmountDisplay(display)}
          required
          disabled={pending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="effectiveFrom">Vigente desde</Label>
        <Input
          id="effectiveFrom"
          name="effectiveFrom"
          type="date"
          defaultValue={today}
          required
          disabled={pending}
        />
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Guardando…
          </>
        ) : (
          "Guardar y entrar"
        )}
      </Button>
    </form>
  );
}
