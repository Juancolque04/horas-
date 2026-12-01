"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { completeWelcomeAction } from "@/features/onboarding/actions";

type WelcomeStepProps = {
  fullName: string;
};

export function WelcomeStep({ fullName }: WelcomeStepProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onContinue() {
    startTransition(async () => {
      const result = await completeWelcomeAction();
      if (result.ok) {
        router.replace(result.data.redirectTo);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          ¡Hola, {fullName.split(" ")[0]}!
        </h1>
        <p className="text-muted-foreground leading-relaxed">
          Horas+ te ayuda a registrar horas extras, calcular montos con tu
          tarifa y llevar el control de lo cobrado — todo en un solo lugar,
          privado y claro.
        </p>
      </div>

      <ul className="space-y-3 text-sm text-muted-foreground">
        <li className="flex gap-2">
          <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
          Registrá jornadas con fecha, horario y motivo
        </li>
        <li className="flex gap-2">
          <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
          Calculá montos automáticamente con tu tarifa
        </li>
        <li className="flex gap-2">
          <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
          Marcá cobros y seguí lo pendiente
        </li>
      </ul>

      <Button
        type="button"
        size="lg"
        className="w-full"
        onClick={onContinue}
        disabled={pending}
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Continuando…
          </>
        ) : (
          "Empezar"
        )}
      </Button>
    </div>
  );
}
