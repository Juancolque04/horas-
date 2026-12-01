import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { postAuthPath, requirePasswordOk } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getTodayLocalDate } from "@/lib/dates";
import { InitialRateForm } from "./initial-rate-form";
import { FinishOnboarding } from "./finish-onboarding";

export const metadata: Metadata = {
  title: "Tarifa horaria",
};

export default async function TarifaOnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ listo?: string }>;
}) {
  const { profile } = await requirePasswordOk();
  if (profile.onboarding_completed) {
    redirect(postAuthPath(profile));
  }

  const params = await searchParams;
  const supabase = await createClient();
  const { count } = await supabase
    .from("hourly_rates")
    .select("id", { count: "exact", head: true })
    .eq("user_id", profile.id);

  const hasRate = (count ?? 0) > 0;
  const showFinish = params.listo === "1" || hasRate;

  return (
    <div className="flex flex-1 flex-col justify-center gap-6">
      <div className="space-y-2">
        <p className="text-sm font-medium text-primary">Paso 3 de 3</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Tu tarifa horaria
        </h1>
        <p className="text-sm text-muted-foreground">
          La usamos para calcular el monto de cada jornada. Podés cambiarla
          después desde Perfil.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        {showFinish ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {hasRate
                ? "Ya tenés una tarifa cargada. Podés entrar a la app."
                : "Guardá tu primera tarifa para continuar."}
            </p>
            {hasRate ? <FinishOnboarding /> : null}
            {!hasRate ? (
              <InitialRateForm defaultDate={getTodayLocalDate()} />
            ) : null}
          </div>
        ) : (
          <InitialRateForm defaultDate={getTodayLocalDate()} />
        )}
      </div>
    </div>
  );
}
