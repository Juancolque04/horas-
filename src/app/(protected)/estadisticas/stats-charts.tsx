"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthBucket } from "@/features/overtime/stats";
import { formatCurrencyARS } from "@/lib/money";
import { formatDuration } from "@/lib/dates";

export default function StatsCharts({
  monthly,
  weekdays,
}: {
  monthly: MonthBucket[];
  weekdays: { label: string; minutes: number }[];
}) {
  const moneyData = monthly.map((m) => ({
    label: m.label,
    cobrado: m.paidCents / 100,
    pendiente: m.pendingCents / 100,
  }));

  return (
    <div className="space-y-8">
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={moneyData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip
              formatter={(value) =>
                formatCurrencyARS(Math.round(Number(value) * 100))
              }
            />
            <Legend />
            <Bar dataKey="cobrado" name="Cobrado" fill="var(--success)" radius={4} />
            <Bar
              dataKey="pendiente"
              name="Pendiente"
              fill="var(--warning)"
              radius={4}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-medium text-muted-foreground">
          Distribución por día (últimos 90 días)
        </h3>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekdays}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                formatter={(value) => formatDuration(Number(value))}
              />
              <Bar
                dataKey="minutes"
                name="Minutos"
                fill="var(--primary)"
                radius={4}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
