"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CirclePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteOvertimeEntryAction } from "@/features/overtime/actions";
import { CollectSheet } from "@/features/overtime/components/hours/collect-sheet";
import { EntryList, EntryListSkeleton } from "@/features/overtime/components/hours/entry-list";
import { EntrySheet } from "@/features/overtime/components/hours/entry-sheet";
import { FilterBar } from "@/features/overtime/components/hours/filter-bar";
import { FiltersSheet, type AppliedFilters } from "@/features/overtime/components/hours/filters-sheet";
import {
  EmptyState,
  Pager,
  SelectionBar,
} from "@/features/overtime/components/hours/list-chrome";
import { PeriodNav, SummaryCard } from "@/features/overtime/components/hours/period-summary";
import { ReverseSheet } from "@/features/overtime/components/hours/reverse-sheet";
import {
  DEFAULT_PAGE_SIZE,
  type CollectDraft,
  type HoursFilters,
  type HoursStatus,
  type HoursSummary,
  type OvertimeListItem,
  type SelectedEntry,
} from "@/features/overtime/components/hours/types";
import { useRegisterOvertime } from "@/features/overtime/components/register-overtime-provider";
import {
  createPaymentAction,
  previewPendingByRangeAction,
  reversePaymentAction,
} from "@/features/payments/actions";
import {
  endOfMonthISO,
  formatDateDisplay,
  startOfMonthISO,
} from "@/lib/dates";

type NavState = {
  from: string;
  to: string;
  status: HoursStatus;
  search?: string;
  order: "asc" | "desc";
  pageSize: number;
  page: number;
};

function buildUrl(state: NavState) {
  const params = new URLSearchParams();
  params.set("from", state.from);
  params.set("to", state.to);
  if (state.status !== "all") params.set("status", state.status);
  if (state.search) params.set("search", state.search);
  if (state.order !== "desc") params.set("order", state.order);
  if (state.pageSize !== DEFAULT_PAGE_SIZE) {
    params.set("pageSize", String(state.pageSize));
  }
  if (state.page > 1) params.set("page", String(state.page));
  return `/horas?${params.toString()}`;
}

type HorasClientProps = {
  today: string;
  items: OvertimeListItem[];
  total: number;
  page: number;
  pageSize: number;
  from: string;
  to: string;
  summary: HoursSummary;
  filters: HoursFilters;
};

export function HorasClient({
  today,
  items,
  total,
  page,
  pageSize,
  from,
  to,
  summary,
  filters,
}: HorasClientProps) {
  const router = useRouter();
  const { openRegister } = useRegisterOvertime();

  const [navPending, startNav] = useTransition();
  const [previewPending, startPreview] = useTransition();
  const [actionPending, startAction] = useTransition();
  const [navKind, setNavKind] = useState<"list" | "range">("list");

  const [searchInput, setSearchInput] = useState(filters.search ?? "");
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const navigateRef = useRef<(patch: Partial<NavState>, kind?: "list" | "range") => void>(
    () => undefined,
  );

  const filterKey = `${from}|${to}|${filters.status}|${filters.search ?? ""}|${filters.order}`;
  const [selectionScope, setSelectionScope] = useState(filterKey);
  const [selected, setSelected] = useState<Map<string, SelectedEntry>>(
    () => new Map(),
  );

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filtersVersion, setFiltersVersion] = useState(0);

  const [entryItem, setEntryItem] = useState<OvertimeListItem | null>(null);
  const [entryOpen, setEntryOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<OvertimeListItem | null>(null);

  const [reverseItem, setReverseItem] = useState<OvertimeListItem | null>(null);
  const [reverseOpen, setReverseOpen] = useState(false);

  const [collect, setCollect] = useState<CollectDraft | null>(null);
  const [collectOpen, setCollectOpen] = useState(false);
  const [collectVersion, setCollectVersion] = useState(0);
  const idempotency = useRef<{ signature: string; key: string } | null>(null);

  if (selectionScope !== filterKey) {
    setSelectionScope(filterKey);
    setSelected(new Map());
  }

  function navigate(
    patch: Partial<NavState>,
    kind: "list" | "range" = "list",
  ) {
    const url = buildUrl({
      from,
      to,
      status: filters.status,
      search: filters.search,
      order: filters.order,
      pageSize,
      page: 1,
      ...patch,
    });
    setNavKind(kind);
    startNav(() => {
      router.push(url, { scroll: patch.page !== undefined });
    });
  }

  useEffect(() => {
    navigateRef.current = navigate;
  });

  useEffect(() => {
    const timer = searchTimer;
    return () => clearTimeout(timer.current);
  }, []);

  function refreshList() {
    setNavKind("range");
    startNav(() => {
      router.refresh();
    });
  }

  function handleSearchChange(value: string) {
    setSearchInput(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      const next = value.trim();
      if (next === (filters.search ?? "")) return;
      navigateRef.current({ search: next || undefined });
    }, 450);
  }

  function handleSearchClear() {
    clearTimeout(searchTimer.current);
    setSearchInput("");
    if (filters.search) navigate({ search: undefined });
  }

  function clearAllFilters() {
    clearTimeout(searchTimer.current);
    setSearchInput("");
    setNavKind("range");
    startNav(() => {
      router.push("/horas");
    });
  }

  const isFullMonth =
    from === startOfMonthISO(from) && to === endOfMonthISO(from);
  const activeFilters =
    (isFullMonth ? 0 : 1) +
    (filters.order !== "desc" ? 1 : 0) +
    (pageSize !== DEFAULT_PAGE_SIZE ? 1 : 0);
  const hasActiveFilters =
    activeFilters > 0 || filters.status !== "all" || Boolean(filters.search);

  const pendingOnPage = useMemo(
    () => items.filter((item) => !item.is_paid),
    [items],
  );
  const selectedTotals = useMemo(() => {
    let cents = 0;
    let minutes = 0;
    for (const entry of selected.values()) {
      cents += entry.amountCents;
      minutes += entry.durationMinutes;
    }
    return { cents, minutes };
  }, [selected]);
  const allPendingSelected =
    pendingOnPage.length > 0 &&
    pendingOnPage.every((item) => selected.has(item.id));

  function toggleItem(item: OvertimeListItem) {
    if (item.is_paid) return;
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(item.id)) next.delete(item.id);
      else {
        next.set(item.id, {
          amountCents: item.amount_cents,
          durationMinutes: item.duration_minutes,
        });
      }
      return next;
    });
  }

  function toggleAllPending() {
    setSelected((prev) => {
      const next = new Map(prev);
      for (const item of pendingOnPage) {
        if (allPendingSelected) next.delete(item.id);
        else {
          next.set(item.id, {
            amountCents: item.amount_cents,
            durationMinutes: item.duration_minutes,
          });
        }
      }
      return next;
    });
  }

  function openFilters() {
    setFiltersVersion((v) => v + 1);
    setFiltersOpen(true);
  }

  function applyFilters(next: AppliedFilters) {
    setFiltersOpen(false);
    navigate(
      {
        from: next.from,
        to: next.to,
        order: next.order,
        pageSize: next.pageSize,
      },
      "range",
    );
  }

  function openEntry(item: OvertimeListItem) {
    setEntryItem(item);
    setEntryOpen(true);
  }

  function openCollect(draft: CollectDraft) {
    setCollect(draft);
    setCollectVersion((v) => v + 1);
    setCollectOpen(true);
  }

  function collectSelection() {
    const ids = [...selected.keys()];
    if (ids.length === 0) return;
    openCollect({
      source: "selection",
      ids,
      count: ids.length,
      totalMinutes: selectedTotals.minutes,
      totalCents: selectedTotals.cents,
    });
  }

  function collectPeriod() {
    startPreview(async () => {
      const preview = await previewPendingByRangeAction(from, to);
      if (!preview.ok) {
        toast.error(preview.error);
        return;
      }
      if (preview.data.count === 0) {
        toast.info("No hay jornadas pendientes en este período");
        return;
      }
      openCollect({ source: "period", ...preview.data });
    });
  }

  function confirmCollect(paymentDate: string) {
    if (!collect) return;
    const signature = `${collect.ids.join(",")}|${paymentDate}`;
    if (idempotency.current?.signature !== signature) {
      idempotency.current = { signature, key: crypto.randomUUID() };
    }
    const idempotencyKey = idempotency.current.key;

    startAction(async () => {
      const result = await createPaymentAction({
        overtimeEntryIds: collect.ids,
        paymentDate,
        idempotencyKey,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        collect.count === 1
          ? "Cobro registrado"
          : `Cobro registrado (${collect.count} jornadas)`,
      );
      setCollectOpen(false);
      setSelected(new Map());
      refreshList();
    });
  }

  function confirmDelete() {
    const target = deleteTarget;
    if (!target) return;
    startAction(async () => {
      const result = await deleteOvertimeEntryAction(target.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Jornada eliminada");
      setDeleteTarget(null);
      setSelected((prev) => {
        if (!prev.has(target.id)) return prev;
        const next = new Map(prev);
        next.delete(target.id);
        return next;
      });
      refreshList();
    });
  }

  function confirmReverse(reason: string) {
    const paymentId = reverseItem?.payment_id;
    if (!paymentId) return;
    startAction(async () => {
      const result = await reversePaymentAction({
        paymentId,
        reversalReason: reason,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Cobro revertido");
      setReverseOpen(false);
      refreshList();
    });
  }

  const summaryLoading = navPending && navKind === "range";
  const hasSelection = selected.size > 0;

  return (
    <div
      className={`mx-auto w-full max-w-2xl space-y-4 animate-in fade-in-0 ${hasSelection ? "pb-24" : ""}`}
    >
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">Mis horas</h1>
          <p className="truncate text-sm text-muted-foreground">
            {formatDateDisplay(from)} – {formatDateDisplay(to)}
          </p>
        </div>
        <Button
          type="button"
          className="hidden h-11 shrink-0 rounded-xl px-4 md:inline-flex"
          onClick={() => openRegister()}
        >
          <CirclePlus />
          Registrar
        </Button>
      </header>

      <PeriodNav
        from={from}
        to={to}
        today={today}
        disabled={navPending}
        onChange={(range) => navigate(range, "range")}
      />

      <SummaryCard
        summary={summary}
        loading={summaryLoading}
        collecting={previewPending}
        onCollectPeriod={collectPeriod}
      />

      <FilterBar
        search={searchInput}
        status={filters.status}
        activeFilters={activeFilters}
        loading={navPending}
        onSearchChange={handleSearchChange}
        onSearchClear={handleSearchClear}
        onStatusChange={(status) => navigate({ status })}
        onOpenFilters={openFilters}
      />

      <section aria-busy={navPending} className="space-y-3 pt-1">
        {navPending ? (
          <>
            <div
              role="status"
              className="flex items-center justify-center gap-2 text-sm text-muted-foreground"
            >
              <Loader2 className="size-4 animate-spin" />
              Actualizando…
            </div>
            <EntryListSkeleton rows={Math.min(Math.max(items.length, 3), 5)} />
          </>
        ) : items.length === 0 ? (
          <EmptyState
            filtered={hasActiveFilters}
            onClear={clearAllFilters}
            onRegister={() => openRegister()}
          />
        ) : (
          <>
            {pendingOnPage.length > 0 ? (
              <div className="flex justify-end px-1">
                <button
                  type="button"
                  onClick={toggleAllPending}
                  className="h-9 rounded-lg px-2 text-sm font-medium text-primary transition-opacity active:opacity-60"
                >
                  {allPendingSelected
                    ? "Quitar selección"
                    : "Seleccionar pendientes"}
                </button>
              </div>
            ) : null}
            <EntryList
              items={items}
              today={today}
              selected={selected}
              onToggle={toggleItem}
              onOpen={openEntry}
            />
          </>
        )}

        {!navPending && items.length > 0 ? (
          <Pager
            page={page}
            pageSize={pageSize}
            total={total}
            loading={navPending}
            onPageChange={(next) => navigate({ page: next })}
          />
        ) : null}
      </section>

      {hasSelection ? (
        <SelectionBar
          count={selected.size}
          totalCents={selectedTotals.cents}
          loading={navPending}
          onClear={() => setSelected(new Map())}
          onCollect={collectSelection}
        />
      ) : null}

      <FiltersSheet
        key={`filters-${filtersVersion}`}
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        today={today}
        applied={{
          from,
          to,
          order: filters.order,
          pageSize,
        }}
        loading={navPending}
        onApply={applyFilters}
      />

      <EntrySheet
        open={entryOpen}
        onOpenChange={setEntryOpen}
        item={entryItem}
        selected={entryItem ? selected.has(entryItem.id) : false}
        onToggleSelect={(item) => {
          toggleItem(item);
          setEntryOpen(false);
        }}
        onDelete={(item) => {
          setEntryOpen(false);
          setDeleteTarget(item);
        }}
        onReverse={(item) => {
          setEntryOpen(false);
          setReverseItem(item);
          setReverseOpen(true);
        }}
      />

      <CollectSheet
        key={`collect-${collectVersion}`}
        open={collectOpen}
        onOpenChange={setCollectOpen}
        today={today}
        draft={collect}
        loading={actionPending}
        onConfirm={confirmCollect}
      />

      <ReverseSheet
        key={`reverse-${reverseItem?.id ?? "none"}`}
        open={reverseOpen}
        onOpenChange={setReverseOpen}
        item={reverseItem}
        loading={actionPending}
        onConfirm={confirmReverse}
      />

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !actionPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta jornada?</AlertDialogTitle>
            <AlertDialogDescription>
              Dejará de contarse en tus totales. Esta acción no se puede
              deshacer fácilmente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              className="h-12 rounded-xl"
              disabled={actionPending}
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              className="h-12 rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={actionPending}
              onClick={(event) => {
                event.preventDefault();
                confirmDelete();
              }}
            >
              {actionPending ? <Loader2 className="size-4 animate-spin" /> : null}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
