import type { Metadata } from "next";
import { requireOnboardingDone } from "@/lib/auth/session";
import { getCurrentRate, listHourlyRates } from "@/features/rates/queries";
import { PerfilClient } from "./perfil-client";

export const metadata: Metadata = {
  title: "Perfil",
};

export default async function PerfilPage() {
  const { profile } = await requireOnboardingDone();
  const [currentRate, rates] = await Promise.all([
    getCurrentRate(),
    listHourlyRates(),
  ]);

  return (
    <PerfilClient
      profile={{
        fullName: profile.full_name,
        username: profile.username,
        role: profile.role,
        themePreference: profile.theme_preference,
      }}
      currentRate={currentRate}
      rates={rates}
    />
  );
}
