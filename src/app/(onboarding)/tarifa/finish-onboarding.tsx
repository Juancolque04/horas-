"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { completeOnboarding } from "@/features/onboarding/actions";

export function FinishOnboarding() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="lg"
      className="w-full"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const result = await completeOnboarding();
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("¡Listo! Ya podés empezar");
          router.replace(result.data.redirectTo);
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
        "Entrar a Horas+"
      )}
    </Button>
  );
}
