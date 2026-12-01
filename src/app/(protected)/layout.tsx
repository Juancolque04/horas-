import { AppShell } from "@/components/layout/app-shell";
import { requireOnboardingDone } from "@/lib/auth/session";
import { getCurrentRateCents } from "@/features/rates/queries";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // En paralelo: evita una ida y vuelta extra a Supabase en cada arranque.
  const [{ profile }, currentRateCents] = await Promise.all([
    requireOnboardingDone(),
    getCurrentRateCents(),
  ]);

  return (
    <AppShell
      profile={{
        fullName: profile.full_name,
        role: profile.role,
        username: profile.username,
      }}
      currentRateCents={currentRateCents}
    >
      {children}
    </AppShell>
  );
}
