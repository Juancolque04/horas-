"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import type { OvertimeListItem } from "@/features/overtime/queries";
import { deleteOvertimeEntryAction } from "@/features/overtime/actions";
import { createPaymentAction } from "@/features/payments/actions";
import { formatCurrencyARS } from "@/lib/money";
import {
  formatDateDisplay,
  formatDuration,
  formatTimeDisplay,
  getTodayLocalDate,
} from "@/lib/dates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function HoursList({
  items,
  total,
  page,
  pageSize,
}: {
  items: OvertimeListItem[];
  total: number;
  page: number;
  pageSize: number;
}) {
  const router = useRouter();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          No hay jornadas para los filtros seleccionados.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2 md:hidden">
        {items.map((item) => (
          <li key={item.id}>
            <Card>
              <CardContent className="flex items-start justify-between gap-2 py-4">
                <div className="min-w-0 space-y-1">
                  <p className="font-medium">{formatDateDisplay(item.work_date)}</p>
                  <p className="truncate text-sm">{item.reason}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatTimeDisplay(item.start_at)} –{" "}
                    {formatTimeDisplay(item.end_at)} ·{" "}
                    {formatDuration(item.duration_minutes)}
                  </p>
                  <Badge variant={item.is_paid ? "secondary" : "outline"}>
                    {item.is_paid ? "Cobrada" : "Pendiente"}
                  </Badge>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <p className="font-semibold tabular-nums">
                    {formatCurrencyARS(item.amount_cents)}
                  </p>
                  <RowMenu item={item} onDone={() => router.refresh()} />
                </div>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-2xl border border-border md:block">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-3 py-3 font-medium">Fecha</th>
              <th className="px-3 py-3 font-medium">Inicio</th>
              <th className="px-3 py-3 font-medium">Fin</th>
              <th className="px-3 py-3 font-medium">Duración</th>
              <th className="px-3 py-3 font-medium">Motivo</th>
              <th className="px-3 py-3 font-medium">Importe</th>
              <th className="px-3 py-3 font-medium">Estado</th>
              <th className="px-3 py-3 font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-border">
                <td className="px-3 py-3">{formatDateDisplay(item.work_date)}</td>
                <td className="px-3 py-3">{formatTimeDisplay(item.start_at)}</td>
                <td className="px-3 py-3">{formatTimeDisplay(item.end_at)}</td>
                <td className="px-3 py-3">
                  {formatDuration(item.duration_minutes)}
                </td>
                <td className="max-w-[220px] truncate px-3 py-3">{item.reason}</td>
                <td className="px-3 py-3 tabular-nums">
                  {formatCurrencyARS(item.amount_cents)}
                </td>
                <td className="px-3 py-3">
                  {item.is_paid ? "Cobrada" : "Pendiente"}
                </td>
                <td className="px-3 py-3">
                  <RowMenu item={item} onDone={() => router.refresh()} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">
            Página {page} de {totalPages}
          </p>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm" disabled={page <= 1}>
              <Link href={`?page=${page - 1}`}>Anterior</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
            >
              <Link href={`?page=${page + 1}`}>Siguiente</Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function RowMenu({
  item,
  onDone,
}: {
  item: OvertimeListItem;
  onDone: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Acciones">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {!item.is_paid && (
          <DropdownMenuItem
            onClick={async () => {
              const result = await createPaymentAction({
                overtimeEntryIds: [item.id],
                paymentDate: getTodayLocalDate(),
                idempotencyKey: crypto.randomUUID(),
              });
              if (!result.ok) toast.error(result.error);
              else {
                toast.success("Cobro registrado");
                onDone();
              }
            }}
          >
            Marcar como cobrado
          </DropdownMenuItem>
        )}
        {!item.is_paid && (
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={async () => {
              if (!window.confirm("¿Eliminar esta jornada pendiente?")) return;
              const result = await deleteOvertimeEntryAction(item.id);
              if (!result.ok) toast.error(result.error);
              else {
                toast.success("Jornada eliminada");
                onDone();
              }
            }}
          >
            Eliminar
          </DropdownMenuItem>
        )}
        {item.is_paid && (
          <DropdownMenuItem disabled>Ya cobrada</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
