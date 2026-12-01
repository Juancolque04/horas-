import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Clock3, Wallet } from "lucide-react";
import { postAuthPath, requirePasswordOk } from "@/lib/auth/session";
import { WelcomeContinue } from "./welcome-continue";

export const metadata: Metadata = {
  title: "Bienvenida",
};

export default async function BienvenidaPage() {
  const { profile } = await requirePasswordOk();
  if (profile.onboarding_completed) {
    redirect(postAuthPath(profile));
  }

  return (
    <div className="flex flex-1 flex-col justify-center gap-8">
      <div className="space-y-2">
        <p className="text-sm font-medium text-primary">Paso 2 de 3</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Hola, {profile.full_name.split(/\s+/)[0]}
        </h1>
        <p className="text-sm text-muted-foreground">
          Horas+ es tu registro personal de horas extras.
        </p>
      </div>

      <ul className="space-y-3">
        {[
          {
            icon: Clock3,
            title: "Registrá jornadas",
            body: "Fecha, horario y motivo con cálculo automático.",
          },
          {
            icon: Wallet,
            title: "Marcá tus cobros",
            body: "Desde Mis horas seleccioná jornadas o cobrá un período completo.",
          },
        ].map((item) => (
          <li
            key={item.title}
            className="flex gap-3 rounded-2xl border border-border bg-card p-4"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <item.icon className="size-5" />
            </span>
            <div>
              <p className="font-medium">{item.title}</p>
              <p className="text-sm text-muted-foreground">{item.body}</p>
            </div>
          </li>
        ))}
      </ul>

      <WelcomeContinue />
    </div>
  );
}
