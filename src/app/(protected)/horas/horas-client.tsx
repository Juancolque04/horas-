"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownUp,
  CirclePlus,
  Loader2,
  MoreHorizontal,
  Trash2,
  Undo2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/shared/pagination";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OvertimeWizard } from "@/features/overtime/components/overtime-wizard";
import { deleteOvertimeEntryAction } from "@/features/overtime/actions";
import {
  createPaymentAction,
  previewPendingByRangeAction,
  reversePaymentAction,
} from "@/features/payments/actions";
import type { OvertimeListItem } from "@/features/overtime/queries";
import { formatCurrencyARS } from "@/lib/money";
import {
  formatDateDisplay,
  formatDuration,
  formatTimeDisplay,
  getTodayLocalDate,
} from "@/lib/dates";
import { cn } from "@/lib/utils";

type Filters = {
  from?: string;
  to?: string;
  status: "all" | "pending" | "paid";
  search?: string;
  order: "asc" | "desc";
  pageSize: number;
};

type Summary = {
  count: number;
  totalMinutes: number;
  totalCents: number;
  pendingCents: number;
  paidCents: number;
};

export function HorasClient({
  items,
  total,
  page,
  pageSize,
  from,
  to,
  summary,
  filters,
  openWizard,
  currentRateCents,
}: {
  items: OvertimeListItem[];
  total: number;
  page: number;
  pageSize: number;
  from: string;
  to: string;
  summary: Summary;
  filters: Filters;
  openWizard: boolean;
  currentRateCents: number | null;
}) {
  const router = useRouter();
  const [wizardForced, setWizardForced] = useState(false);
  const wizardOpen = openWizard || wizardForced;
  const [pending, startTransition] = useTransition();
  const filterKey = `${from}|${to}|${filters.status}|${filters.search ?? ""}|${filters.order}`;
  const [selectionScope, setSelectionScope] = useState(filterKey);
  const [selected, setSelected] = useState<Map<string, number>>(new Map());
  const [paymentDate, setPaymentDate] = useState(getTodayLocalDate());

  if (selectionScope !== filterKey) {
    setSelectionScope(filterKey);
    setSelected(new Map());
  }

  const pendingOnPage = useMemo(
    () => items.filter((item) => !item.is_paid),
    [items],
  );

  const selectedCount = selected.size;
  const selectedTotalCents = useMemo(
    () => [...selected.values()].reduce((sum, cents) => sum + cents, 0),
    [selected],
  );

  const allPendingSelected =
    pendingOnPage.length > 0 &&
    pendingOnPage.every((item) => selected.has(item.id));

  function applyFilters(
    next: Partial<Filters & { page?: number; from?: string; to?: string }>,
  ) {
    const params = new URLSearchParams();
    const merged = {
      ...filters,
      from,
      to,
      pageSize,
      page,
      ...next,
    };
    if (merged.from) params.set("from", merged.from);
    if (merged.to) params.set("to", merged.to);
    if (merged.status && merged.status !== "all") {
      params.set("status", merged.status);
    }
    if (merged.search) params.set("search", merged.search);
    if (merged.order && merged.order !== "desc") {
      params.set("order", merged.order);
    }
    if (merged.pageSize && merged.pageSize !== 20) {
      params.set("pageSize", String(merged.pageSize));
    }
    if (merged.page && merged.page > 1) {
      params.set("page", String(merged.page));
    }
    router.push(`/horas?${params.toString()}`);
  }

  function toggleRow(item: OvertimeListItem) {
    if (item.is_paid) return;
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.set(item.id, item.amount_cents);
      return next;
    });
  }

  function toggleAllPendingOnPage(checked: boolean) {
    setSelected((prev) => {
      const next = new Map(prev);
      for (const item of pendingOnPage) {
        if (checked) next.set(item.id, item.amount_cents);
        else next.delete(item.id);
      }
      return next;
    });
  }

  function onDelete(id: string) {
    if (
      !confirm(
        "¿Eliminar esta jornada? Esta acción no se puede deshacer fácilmente.",
      )
    ) {
      return;
    }
    startTransition(async () => {
      const result = await deleteOvertimeEntryAction(id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Jornada eliminada");
      router.refresh();
    });
  }

  function onCollectSelected() {
    const ids = [...selected.keys()];
    if (ids.length === 0) {
      toast.error("Seleccioná al menos una jornada pendiente");
      return;
    }
    startTransition(async () => {
      const result = await createPaymentAction({
        overtimeEntryIds: ids,
        paymentDate,
        idempotencyKey: crypto.randomUUID(),
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        ids.length === 1
          ? "Cobro registrado"
          : `Cobro registrado (${ids.length} jornadas)`,
      );
      setSelected(new Map());
      router.refresh();
    });
  }

  function onCollectRange() {
    startTransition(async () => {
      const preview = await previewPendingByRangeAction(from, to);
      if (!preview.ok) {
        toast.error(preview.error);
        return;
      }
      const ok = confirm(
        `¿Cobrar ${preview.data.count} jornada${preview.data.count === 1 ? "" : "s"} pendientes del período?\n` +
          `${formatDuration(preview.data.totalMinutes)} · ${formatCurrencyARS(preview.data.totalCents)}`,
      );
      if (!ok) return;

      const result = await createPaymentAction({
        overtimeEntryIds: preview.data.ids,
        paymentDate,
        idempotencyKey: crypto.randomUUID(),
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Cobro del período registrado");
      setSelected(new Map());
      router.refresh();
    });
  }

  function onReverse(paymentId: string) {
    const reason = prompt("Motivo de la reversión:");
    if (!reason || reason.trim().length < 3) return;
    startTransition(async () => {
      const result = await reversePaymentAction({
        paymentId,
        reversalReason: reason.trim(),
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Cobro revertido");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
            Mis horas
          </h1>
          <p className="mt-0.5 truncate text-xs text-muted-foreground md:text-sm">
            {formatDateDisplay(from)} — {formatDateDisplay(to)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending || summary.pendingCents <= 0}
            onClick={onCollectRange}
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Wallet className="size-4" />
            )}
            Cobrar período
          </Button>
          <Button
            size="sm"
            onClick={() => setWizardForced(true)}
          >
            <CirclePlus className="size-4" />
            Registrar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-3 sm:grid-cols-4">
        <SummaryChip label="Jornadas" value={String(summary.count)} />
        <SummaryChip
          label="Tiempo"
          value={formatDuration(summary.totalMinutes)}
        />
        <SummaryChip
          label="Pendiente"
          value={formatCurrencyARS(summary.pendingCents)}
        />
        <SummaryChip
          label="Total"
          value={formatCurrencyARS(summary.totalCents)}
        />
      </div>

      <form
        className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          applyFilters({
            from: String(fd.get("from") || from),
            to: String(fd.get("to") || to),
            search: String(fd.get("search") || "") || undefined,
            page: 1,
          });
        }}
      >
        <Input
          name="from"
          type="date"
          defaultValue={from}
          aria-label="Desde"
          className="h-9 w-[9.5rem] border-0 bg-muted/50 text-xs shadow-none md:text-sm"
        />
        <Input
          name="to"
          type="date"
          defaultValue={to}
          aria-label="Hasta"
          className="h-9 w-[9.5rem] border-0 bg-muted/50 text-xs shadow-none md:text-sm"
        />
        <Select
          value={filters.status}
          onValueChange={(status: "all" | "pending" | "paid") =>
            applyFilters({ status, page: 1 })
          }
        >
          <SelectTrigger
            className="h-9 w-[8.5rem] border-0 bg-muted/50 text-xs shadow-none md:text-sm"
            aria-label="Estado"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            <SelectItem value="pending">Pendientes</SelectItem>
            <SelectItem value="paid">Cobradas</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={filters.order}
          onValueChange={(order: "asc" | "desc") =>
            applyFilters({ order, page: 1 })
          }
        >
          <SelectTrigger
            className="h-9 w-[10rem] border-0 bg-muted/50 text-xs shadow-none md:text-sm"
            aria-label="Orden"
          >
            <ArrowDownUp className="size-3.5 opacity-60" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="desc">Más recientes</SelectItem>
            <SelectItem value="asc">Más antiguas</SelectItem>
          </SelectContent>
        </Select>
        <Input
          name="search"
          defaultValue={filters.search ?? ""}
          placeholder="Buscar motivo"
          aria-label="Buscar motivo"
          className="h-9 min-w-[8rem] flex-1 border-0 bg-muted/50 text-xs shadow-none md:text-sm"
        />
        <Button type="submit" size="sm" className="h-9">
          Filtrar
        </Button>
      </form>

      {selectedCount > 0 ? (
        <div className="sticky top-2 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-primary/20 bg-card px-3 py-2 shadow-sm">
          <p className="text-xs text-muted-foreground md:text-sm">
            <span className="font-semibold text-foreground">
              {selectedCount}
            </span>{" "}
            seleccionada{selectedCount === 1 ? "" : "s"} ·{" "}
            <span className="font-semibold tabular-nums text-foreground">
              {formatCurrencyARS(selectedTotalCents)}
            </span>
          </p>
          <Input
            type="date"
            value={paymentDate}
            max={getTodayLocalDate()}
            onChange={(e) => setPaymentDate(e.target.value)}
            aria-label="Fecha de cobro"
            className="h-8 w-[9.5rem] text-xs"
          />
          <Button
            size="sm"
            className="h-8"
            disabled={pending || selectedCount === 0}
            onClick={onCollectSelected}
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Wallet className="size-4" />
            )}
            Cobrar selección
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8"
            onClick={() => setSelected(new Map())}
          >
            Limpiar
          </Button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[38rem] border-collapse text-left text-xs md:text-sm">
            <thead className="sticky top-0 z-[1] bg-muted/60 backdrop-blur">
              <tr className="border-b border-border text-[11px] font-medium uppercase tracking-wide text-muted-foreground md:text-xs">
                <th className="w-10 px-3 py-2.5 md:px-4">
                  <Checkbox
                    checked={allPendingSelected}
                    disabled={pendingOnPage.length === 0}
                    onCheckedChange={(value) =>
                      toggleAllPendingOnPage(value === true)
                    }
                    aria-label="Seleccionar pendientes de esta página"
                  />
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium md:px-4">
                  Fecha
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium md:px-4">
                  Horario
                </th>
                <th className="px-3 py-2.5 font-medium md:px-4">Motivo</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium md:px-4">
                  Duración
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium md:px-4">
                  Monto
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium md:px-4">
                  Estado
                </th>
                <th className="w-10 px-2 py-2.5 md:px-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-muted-foreground"
                  >
                    No hay jornadas en este período.
                  </td>
                </tr>
              ) : (
                items.map((item, index) => {
                  const isSelected = selected.has(item.id);
                  return (
                    <tr
                      key={item.id}
                      onClick={() => toggleRow(item)}
                      className={cn(
                        "border-b border-border/60 transition-colors last:border-b-0",
                        item.is_paid
                          ? "hover:bg-muted/30"
                          : "cursor-pointer hover:bg-primary/[0.04]",
                        isSelected && "bg-primary/[0.07]",
                        !isSelected && index % 2 === 1 && "bg-muted/20",
                      )}
                    >
                      <td
                        className="px-3 py-2.5 md:px-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {!item.is_paid ? (
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleRow(item)}
                            aria-label={`Seleccionar jornada del ${formatDateDisplay(item.work_date)}`}
                          />
                        ) : (
                          <span className="inline-block size-5" aria-hidden />
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-medium tabular-nums md:px-4">
                        {formatDateDisplay(item.work_date)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-muted-foreground md:px-4">
                        {formatTimeDisplay(item.start_at)}–
                        {formatTimeDisplay(item.end_at)}
                      </td>
                      <td
                        className="max-w-[9rem] truncate px-3 py-2.5 md:max-w-[18rem] md:px-4"
                        title={item.reason}
                      >
                        {item.reason}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground md:px-4">
                        {formatDuration(item.duration_minutes)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium tabular-nums md:px-4">
                        {formatCurrencyARS(item.amount_cents)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 md:px-4">
                        <StatusPill paid={item.is_paid} />
                      </td>
                      <td
                        className="px-1 py-1.5 text-right md:px-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              aria-label="Acciones"
                              disabled={pending}
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {!item.is_paid ? (
                              <>
                                <DropdownMenuItem
                                  disabled={pending}
                                  onClick={() => {
                                    setSelected(
                                      new Map([[item.id, item.amount_cents]]),
                                    );
                                  }}
                                >
                                  <Wallet className="size-4" />
                                  Seleccionar para cobrar
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  disabled={pending}
                                  onClick={() => onDelete(item.id)}
                                  className="text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="size-4" />
                                  Eliminar
                                </DropdownMenuItem>
                              </>
                            ) : item.payment_id ? (
                              <DropdownMenuItem
                                disabled={pending}
                                onClick={() => onReverse(item.payment_id!)}
                              >
                                <Undo2 className="size-4" />
                                Revertir cobro
                              </DropdownMenuItem>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto border-t border-border px-3 py-2 md:px-4">
          <Select
            value={String(pageSize)}
            onValueChange={(value) =>
              applyFilters({ pageSize: Number(value), page: 1 })
            }
          >
            <SelectTrigger
              className="h-7 w-[3.75rem] shrink-0 border-0 bg-transparent px-1.5 text-[11px] shadow-none"
              aria-label="Cantidad por página"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>

          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={(nextPage) => applyFilters({ page: nextPage })}
            className="ml-auto"
          />
        </div>
      </div>

      <OvertimeWizard
        open={wizardOpen}
        onOpenChange={(next) => {
          setWizardForced(next);
          if (!next && openWizard) {
            router.replace("/horas");
          }
        }}
        currentRateCents={currentRateCents}
      />
    </div>
  );
}

function SummaryChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-muted/40 px-2.5 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="truncate text-sm font-semibold tabular-nums tracking-tight">
        {value}
      </p>
    </div>
  );
}

function StatusPill({ paid }: { paid: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium",
        paid ? "bg-success/10 text-success" : "bg-warning/10 text-warning",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          paid ? "bg-success" : "bg-warning",
        )}
      />
      {paid ? "Cobrado" : "Pendiente"}
    </span>
  );
}
