import { Suspense } from "react";
import type { Metadata } from "next";
import { Logo } from "@/components/shared/logo";
import { AuthFormSkeleton } from "@/components/shared/page-skeletons";
import { LoginForm } from "./login-form";
import { APP_DESCRIPTION, APP_NAME } from "@/config/app";

export const metadata: Metadata = {
  title: "Ingresar",
  description: APP_DESCRIPTION,
};

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">
      <div className="mb-8 space-y-3 text-center">
        <div className="flex justify-center">
          <Logo className="scale-110" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Bienvenido a {APP_NAME}
        </h1>
        <p className="text-sm text-muted-foreground">
          Controlá tus horas extras, tarifas y cobros en un solo lugar.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <Suspense fallback={<AuthFormSkeleton />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
