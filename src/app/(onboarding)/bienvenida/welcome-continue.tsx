"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { completeWelcomeAction } from "@/features/onboarding/actions";

export function WelcomeContinue() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="lg"
      className="w-full"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const result = await completeWelcomeAction();
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          router.push(result.data.redirectTo);
        });
      }}
    >
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" />
          Continuando…
        </>
      ) : (
        "Configurar mi tarifa"
      )}
    </Button>
  );
}
