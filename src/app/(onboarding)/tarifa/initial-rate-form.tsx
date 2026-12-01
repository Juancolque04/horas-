"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/currency-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveInitialRate } from "@/features/onboarding/actions";
import { parsePesosInput } from "@/lib/money";

export function InitialRateForm({ defaultDate }: { defaultDate: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [amountDisplay, setAmountDisplay] = useState("");
  const [pending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const amountPesos = parsePesosInput(amountDisplay);
    const effectiveFrom = String(form.get("effectiveFrom") ?? defaultDate);

    if (amountPesos == null || amountPesos <= 0) {
      setError("Ingresá un importe válido");
      return;
    }

    startTransition(async () => {
      const result = await saveInitialRate({ amountPesos, effectiveFrom });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("Tarifa guardada");
      router.replace(result.data.redirectTo);
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <div className="space-y-2">
        <Label htmlFor="amountPesos">Tarifa por hora (ARS)</Label>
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
          defaultValue={defaultDate}
          required
          disabled={pending}
        />
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Guardando…
          </>
        ) : (
          "Guardar tarifa"
        )}
      </Button>
    </form>
  );
}
