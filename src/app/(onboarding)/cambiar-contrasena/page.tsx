import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { postAuthPath, requireActiveAccount } from "@/lib/auth/session";
import { FirstPasswordForm } from "./first-password-form";

export const metadata: Metadata = {
  title: "Cambiar contraseña",
};

export default async function CambiarContrasenaPage() {
  const { profile } = await requireActiveAccount();
  if (!profile.must_change_password) {
    redirect(postAuthPath(profile));
  }

  return (
    <div className="flex flex-1 flex-col justify-center gap-6">
      <div className="space-y-2">
        <p className="text-sm font-medium text-primary">Paso 1 de 3</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Creá tu contraseña
        </h1>
        <p className="text-sm text-muted-foreground">
          Por seguridad, reemplazá la contraseña temporal antes de continuar.
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <FirstPasswordForm />
      </div>
    </div>
  );
}
