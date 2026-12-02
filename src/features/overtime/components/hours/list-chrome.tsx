"use client";

import {
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  Loader2,
  SearchX,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrencyARS } from "@/lib/money";

type PagerProps = {
  page: number;
  pageSize: number;
  total: number;
  loading: boolean;
  onPageChange: (page: number) => void;
};

export function Pager({
  page,
  pageSize,
  total,
  loading,
  onPageChange,
}: PagerProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0 || totalPages === 1) {
    return (
      <p className="pt-1 text-center text-xs text-muted-foreground">
        {total} {total === 1 ? "jornada" : "jornadas"}
      </p>
    );
  }

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label="Paginación"
      className="flex items-center justify-between gap-2 pt-1"
    >
      <Button
        type="button"
        variant="outline"
        className="h-12 rounded-xl px-4"
        disabled={page <= 1 || loading}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft />
        Anterior
      </Button>
      <div className="min-w-0 text-center">
        <p className="flex items-center justify-center gap-1.5 text-sm font-medium tabular-nums">
          {loading ? <Loader2 className="size-3.5 animate-spin" /> : null}
          Página {page} de {totalPages}
        </p>
        <p className="text-xs tabular-nums text-muted-foreground">
          {start}–{end} de {total}
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        className="h-12 rounded-xl px-4"
        disabled={page >= totalPages || loading}
        onClick={() => onPageChange(page + 1)}
      >
        Siguiente
        <ChevronRight />
      </Button>
    </nav>
  );
}

type EmptyStateProps = {
  filtered: boolean;
  onClear: () => void;
  onRegister: () => void;
};

export function EmptyState({ filtered, onClear, onRegister }: EmptyStateProps) {
  const Icon = filtered ? SearchX : CalendarX2;
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-12 text-center animate-in fade-in-0 slide-in-from-bottom-2">
      <span className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-7" />
      </span>
      <h3 className="mt-4 text-base font-semibold">
        {filtered ? "No hay resultados" : "Todavía no hay jornadas"}
      </h3>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">
        {filtered
          ? "Probá con otro período, otro estado o una búsqueda distinta."
          : "No registraste horas extras en este período."}
      </p>
      {filtered ? (
        <Button
          type="button"
          variant="outline"
          className="mt-5 h-11 rounded-xl"
          onClick={onClear}
        >
          Limpiar filtros
        </Button>
      ) : (
        <Button
          type="button"
          className="mt-5 h-11 rounded-xl"
          onClick={onRegister}
        >
          <CirclePlus />
          Registrar horas
        </Button>
      )}
    </div>
  );
}

type SelectionBarProps = {
  count: number;
  totalCents: number;
  loading: boolean;
  onClear: () => void;
  onCollect: () => void;
};

export function SelectionBar({
  count,
  totalCents,
  loading,
  onClear,
  onCollect,
}: SelectionBarProps) {
  return (
    <div className="selection-bar fixed inset-x-3 z-30 mx-auto max-w-xl animate-in fade-in-0 slide-in-from-bottom-3">
      <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-2 pl-4 shadow-xl">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted-foreground">
            {count} {count === 1 ? "seleccionada" : "seleccionadas"}
          </p>
          <p className="truncate text-base font-semibold tabular-nums">
            {formatCurrencyARS(totalCents)}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          className="h-11 rounded-xl px-3"
          disabled={loading}
          onClick={onClear}
        >
          Limpiar
        </Button>
        <Button
          type="button"
          className="h-11 rounded-xl px-4"
          disabled={loading}
          onClick={onCollect}
        >
          {loading ? <Loader2 className="animate-spin" /> : <Wallet />}
          Cobrar
        </Button>
      </div>
    </div>
  );
}
