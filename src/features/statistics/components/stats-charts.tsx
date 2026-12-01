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
import { centsToPesos } from "@/lib/money";

export function StatsCharts({
  months,
}: {
  months: Array<{
    month: string;
    minutes: number;
    generated: number;
    received: number;
  }>;
}) {
  const data = months.map((m) => ({
    mes: m.month,
    horas: Math.round((m.minutes / 60) * 10) / 10,
    generado: centsToPesos(m.generated),
    recibido: centsToPesos(m.received),
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="mes" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Legend />
          <Bar dataKey="horas" fill="var(--primary)" name="Horas" radius={6} />
          <Bar
            dataKey="generado"
            fill="var(--success)"
            name="Generado $"
            radius={6}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
