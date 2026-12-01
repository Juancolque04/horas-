import type { Metadata } from "next";
import {
  getPersonalMonthlyStats,
  getWeekdayDistribution,
} from "@/features/overtime/stats";
import { formatCurrencyARS } from "@/lib/money";
import { formatDuration } from "@/lib/dates";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import StatsCharts from "./stats-charts";

export const metadata: Metadata = {
  title: "Estadísticas",
};

export default async function EstadisticasPage() {
  const [monthly, weekdays] = await Promise.all([
    getPersonalMonthlyStats(6),
    getWeekdayDistribution(),
  ]);

  const totals = monthly.reduce(
    (acc, m) => {
      acc.minutes += m.totalMinutes;
      acc.cents += m.totalCents;
      acc.count += m.count;
      return acc;
    },
    { minutes: 0, cents: 0, count: 0 },
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Estadísticas</h1>
        <p className="text-sm text-muted-foreground">
          Solo tus datos personales de los últimos meses.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Horas (6 meses)</CardDescription>
            <CardTitle>{formatDuration(totals.minutes)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Monto acumulado</CardDescription>
            <CardTitle>{formatCurrencyARS(totals.cents)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Jornadas</CardDescription>
            <CardTitle>{totals.count}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Evolución mensual</CardTitle>
          <CardDescription>Minutos y montos por mes</CardDescription>
        </CardHeader>
        <CardContent>
          <StatsCharts monthly={monthly} weekdays={weekdays} />
        </CardContent>
      </Card>
    </div>
  );
}
