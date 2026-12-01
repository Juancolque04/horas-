import { AppShell } from "@/components/layout/app-shell";
import { requireOnboardingDone } from "@/lib/auth/session";
import { getCurrentRateCents } from "@/features/rates/queries";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireOnboardingDone();
  const currentRateCents = await getCurrentRateCents();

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
