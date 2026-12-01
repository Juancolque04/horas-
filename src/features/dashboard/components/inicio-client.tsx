"use client";

import { useState } from "react";
import Link from "next/link";
import { BarChart3, CirclePlus, Clock3, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Greeting } from "@/features/dashboard/components/greeting";
import { OvertimeWizard } from "@/features/overtime/components/overtime-wizard";
import { formatCurrencyARS } from "@/lib/money";
import { formatDateDisplay, formatDuration, formatTimeDisplay } from "@/lib/dates";
import type { OvertimeListItem } from "@/features/overtime/queries";

type Summary = {
  count: number;
  totalMinutes: number;
  totalCents: number;
  pendingCents: number;
  paidCents: number;
};

export function InicioClient({
  fullName,
  summary,
  recent,
  currentRateCents,
}: {
  fullName: string;
  summary: Summary;
  recent: OvertimeListItem[];
  currentRateCents: number | null;
}) {
  const [open, setOpen] = useState(false);
  const empty = recent.length === 0 && summary.count === 0;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <Greeting fullName={fullName} />
        <Button onClick={() => setOpen(true)} className="shrink-0">
          <CirclePlus className="size-4" />
          Registrar
        </Button>
      </div>

      {empty ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle>Empezá a registrar</CardTitle>
            <CardDescription>
              Todavía no tenés horas extras este mes. Cargá tu primera jornada
              para ver el resumen acá.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setOpen(true)}>
              <CirclePlus className="size-4" />
              Registrar horas
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              icon={Clock3}
              label="Este mes"
              value={formatDuration(summary.totalMinutes)}
              hint={`${summary.count} jornada${summary.count === 1 ? "" : "s"}`}
            />
            <StatCard
              icon={Wallet}
              label="Pendiente de cobro"
              value={formatCurrencyARS(summary.pendingCents)}
              hint={`Cobrado: ${formatCurrencyARS(summary.paidCents)}`}
            />
            <StatCard
              icon={BarChart3}
              label="Total del mes"
              value={formatCurrencyARS(summary.totalCents)}
              hint={
                currentRateCents
                  ? `Tarifa: ${formatCurrencyARS(currentRateCents)}/h`
                  : "Sin tarifa vigente"
              }
            />
          </div>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Últimas jornadas</h2>
              <Button asChild variant="ghost" size="sm">
                <Link href="/estadisticas">Ver estadísticas</Link>
              </Button>
            </div>
            <ul className="space-y-2">
              {recent.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.reason}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatDateDisplay(item.work_date)} ·{" "}
                      {formatTimeDisplay(item.start_at)}–
                      {formatTimeDisplay(item.end_at)} ·{" "}
                      {formatDuration(item.duration_minutes)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-medium">
                      {formatCurrencyARS(item.amount_cents)}
                    </p>
                    <Badge variant={item.is_paid ? "success" : "warning"}>
                      {item.is_paid ? "Cobrado" : "Pendiente"}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <Link href="/horas">Ver todas las horas</Link>
            </Button>
          </section>
        </>
      )}

      <OvertimeWizard
        open={open}
        onOpenChange={setOpen}
        currentRateCents={currentRateCents}
      />
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Clock3;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription className="flex items-center gap-2">
          <Icon className="size-4" />
          {label}
        </CardDescription>
        <CardTitle className="text-xl">{value}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}
