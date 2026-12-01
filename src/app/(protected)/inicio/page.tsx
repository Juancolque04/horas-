import type { Metadata } from "next";
import {
  endOfMonthISO,
  getTodayLocalDate,
  startOfMonthISO,
} from "@/lib/dates";
import { requireOnboardingDone } from "@/lib/auth/session";
import {
  getOvertimeSummary,
  getRecentOvertime,
} from "@/features/overtime/queries";
import { getCurrentRateCents } from "@/features/rates/queries";
import { InicioClient } from "@/features/dashboard/components/inicio-client";

export const metadata: Metadata = {
  title: "Inicio",
};

export default async function InicioPage() {
  const { profile } = await requireOnboardingDone();
  const today = getTodayLocalDate();
  const from = startOfMonthISO(today);
  const to = endOfMonthISO(today);

  const [summary, recent, currentRateCents] = await Promise.all([
    getOvertimeSummary(from, to),
    getRecentOvertime(5),
    getCurrentRateCents(),
  ]);

  return (
    <InicioClient
      fullName={profile.full_name}
      summary={summary}
      recent={recent}
      currentRateCents={currentRateCents}
    />
  );
}
