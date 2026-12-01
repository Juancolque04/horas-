"use client";

import { Suspense, type ReactNode } from "react";
import { BottomNav } from "@/components/layout/bottom-nav";
import { NavigationProgress } from "@/components/layout/navigation-progress";
import { Sidebar } from "@/components/layout/sidebar";
import { OfflineBanner } from "@/components/pwa/offline-banner";
import {
  RegisterOvertimeProvider,
  useRegisterOvertime,
} from "@/features/overtime/components/register-overtime-provider";
import type { UserRole } from "@/lib/supabase/types";

export type AppShellProfile = {
  fullName: string;
  role: UserRole;
  username: string;
};

export function AppShell({
  children,
  profile,
  currentRateCents = null,
}: {
  children: ReactNode;
  profile: AppShellProfile;
  currentRateCents?: number | null;
}) {
  return (
    <RegisterOvertimeProvider
      currentRateCents={currentRateCents}
      draftScope={profile.username}
    >
      <ShellLayout profile={profile}>{children}</ShellLayout>
    </RegisterOvertimeProvider>
  );
}

function ShellLayout({
  children,
  profile,
}: {
  children: ReactNode;
  profile: AppShellProfile;
}) {
  const { openRegister } = useRegisterOvertime();

  return (
    <div className="flex min-h-dvh bg-background">
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>
      <Sidebar
        fullName={profile.fullName}
        username={profile.username}
        role={profile.role}
        onRegister={openRegister}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-40 pt-[calc(env(safe-area-inset-top)+1.75rem)] md:px-8 md:pb-10 md:pt-10">
          {children}
        </main>
        <BottomNav onRegister={openRegister} />
      </div>
    </div>
  );
}
