import { redirect } from "next/navigation";
import { Logo } from "@/components/shared/logo";
import {
  postAuthPath,
  requireActiveAccount,
} from "@/lib/auth/session";

export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireActiveAccount();

  // Si ya terminó todo el onboarding, mandarlo a la app.
  if (!profile.must_change_password && profile.onboarding_completed) {
    redirect(postAuthPath(profile));
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center justify-center px-5 py-6 pt-safe">
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 pb-10">
        {children}
      </main>
    </div>
  );
}
