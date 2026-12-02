"use client";

import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { SegmentedControl } from "@/components/shared/segmented-control";
import type { HoursStatus } from "./types";

const STATUS_OPTIONS = [
  { value: "all", label: "Todas" },
  { value: "pending", label: "Pendientes" },
  { value: "paid", label: "Cobradas" },
] as const;

type FilterBarProps = {
  search: string;
  status: HoursStatus;
  activeFilters: number;
  loading: boolean;
  onSearchChange: (value: string) => void;
  onSearchClear: () => void;
  onStatusChange: (status: HoursStatus) => void;
  onOpenFilters: () => void;
};

export function FilterBar({
  search,
  status,
  activeFilters,
  loading,
  onSearchChange,
  onSearchClear,
  onStatusChange,
  onOpenFilters,
}: FilterBarProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            inputMode="search"
            enterKeyHint="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Buscar por motivo"
            aria-label="Buscar por motivo"
            autoComplete="off"
            className="h-12 w-full rounded-xl border border-input bg-card pl-10 pr-11 text-base outline-none transition-shadow placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:hidden"
          />
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2">
            {loading && search ? (
              <span className="flex size-9 items-center justify-center">
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
              </span>
            ) : search ? (
              <button
                type="button"
                aria-label="Borrar búsqueda"
                onClick={onSearchClear}
                className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent active:scale-90"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenFilters}
          aria-label="Abrir filtros"
          className="relative flex size-12 shrink-0 items-center justify-center rounded-xl border border-input bg-card transition-transform active:scale-95"
        >
          <SlidersHorizontal className="size-5" />
          {activeFilters > 0 ? (
            <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
              {activeFilters}
            </span>
          ) : null}
        </button>
      </div>

      <SegmentedControl
        ariaLabel="Estado de cobro"
        options={STATUS_OPTIONS}
        value={status}
        onChange={onStatusChange}
      />
    </div>
  );
}
