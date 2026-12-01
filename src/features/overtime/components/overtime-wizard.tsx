"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
} from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { Check, ChevronLeft, ChevronRight, Loader2, Pencil, X } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  buildStartEnd,
  crossesMidnight,
  formatDuration,
  formatLongDateDisplay,
  formatShortDateDisplay,
  getTodayLocalDate,
} from "@/lib/dates";
import { formatCurrencyARS, calculateAmountCents } from "@/lib/money";
import { createOvertimeEntryAction, getReasonSuggestionsAction } from "../actions";
import { useVisualViewport } from "@/hooks/use-visual-viewport";
import { cn } from "@/lib/utils";
import { DateStep, relativeDayLabel } from "./wizard/date-step";
import { TimeStep } from "./wizard/time-step";
import { useOvertimeDraft } from "./wizard/use-overtime-draft";

type WizardProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentRateCents: number | null;
  /** Identifica al usuario para aislar el borrador local. */
  draftScope: string;
};

const STEPS = ["Fecha", "Horario", "Motivo", "Confirmar"] as const;
const LAST_STEP = STEPS.length - 1;
const DEFAULT_START = "18:00";
const DEFAULT_END = "21:00";
const REASON_MAX = 500;

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Asistente de registro: capa a pantalla completa en móvil (modal centrado en
 * escritorio) con alto fijo. Cabecera y pie nunca se mueven; solo scrollea el
 * contenido del paso. No se cierra por gestos ni por tocar afuera.
 */
export function OvertimeWizard({
  open,
  onOpenChange,
  currentRateCents,
  draftScope,
}: WizardProps) {
  const viewport = useVisualViewport();
  const contentRef = useRef<HTMLDivElement>(null);
  const closeRequestRef = useRef<(() => void) | null>(null);

  const registerCloseRequest = useCallback((fn: (() => void) | null) => {
    closeRequestRef.current = fn;
  }, []);

  const style = {
    "--wizard-h": viewport.height != null ? `${viewport.height}px` : "100dvh",
    "--wizard-top": `${viewport.top}px`,
  } as CSSProperties;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 hidden bg-black/50 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 md:block" />
        <DialogPrimitive.Content
          ref={contentRef}
          style={style}
          onInteractOutside={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => {
            e.preventDefault();
            closeRequestRef.current?.();
          }}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            contentRef.current?.focus();
          }}
          className={cn(
            "fixed left-0 right-0 top-[var(--wizard-top)] z-50 flex h-[var(--wizard-h)] flex-col overflow-hidden bg-background outline-none",
            "data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-2",
            "md:left-1/2 md:right-auto md:top-1/2 md:h-[44rem] md:max-h-[92dvh] md:w-[28.5rem] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:border md:border-border md:shadow-xl",
          )}
        >
          <DialogPrimitive.Title className="sr-only">
            Registrar horas extras
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Completá los cuatro pasos para guardar una jornada de horas extras.
          </DialogPrimitive.Description>
          <WizardBody
            onClose={() => onOpenChange(false)}
            currentRateCents={currentRateCents}
            draftScope={draftScope}
            keyboardOpen={viewport.keyboardOpen}
            registerCloseRequest={registerCloseRequest}
          />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

type BodyProps = {
  onClose: () => void;
  currentRateCents: number | null;
  draftScope: string;
  keyboardOpen: boolean;
  registerCloseRequest: (fn: (() => void) | null) => void;
};

type SuccessState = {
  minutes: number;
  amount: number | null;
  workDate: string;
  startTime: string;
  endTime: string;
};

function WizardBody({
  onClose,
  currentRateCents,
  draftScope,
  keyboardOpen,
  registerCloseRequest,
}: BodyProps) {
  const today = getTodayLocalDate();
  const { load, save, clear } = useOvertimeDraft(draftScope);
  const [initial] = useState(() => load(today));

  const [step, setStep] = useState(initial?.step ?? 0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [workDate, setWorkDate] = useState(initial?.workDate ?? today);
  const [startTime, setStartTime] = useState(initial?.startTime ?? DEFAULT_START);
  const [endTime, setEndTime] = useState(initial?.endTime ?? DEFAULT_END);
  const [reason, setReason] = useState(initial?.reason ?? "");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [success, setSuccess] = useState<SuccessState | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [pending, startTransition] = useTransition();
  const keyRef = useRef<{ sig: string; key: string } | null>(null);

  const dirty =
    step > 0 ||
    reason.trim().length > 0 ||
    workDate !== today ||
    startTime !== DEFAULT_START ||
    endTime !== DEFAULT_END;

  useEffect(() => {
    if (initial) toast.info("Retomamos tu borrador");
  }, [initial]);

  useEffect(() => {
    let cancelled = false;
    void getReasonSuggestionsAction()
      .then((items) => {
        if (!cancelled) setSuggestions(items);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Autoguardado del borrador (sobrevive a "atrás", cierres y recargas).
  useEffect(() => {
    if (success) return;
    if (!dirty) {
      clear();
      return;
    }
    save({ workDate, startTime, endTime, reason, step });
  }, [success, dirty, clear, save, workDate, startTime, endTime, reason, step]);

  const computed = useMemo(() => {
    const empty = {
      durationMinutes: 0,
      crosses: crossesMidnight(startTime, endTime),
      amount: null as number | null,
    };
    if (workDate > today) {
      return { ...empty, error: "No podés registrar jornadas futuras" };
    }
    try {
      const result = buildStartEnd(workDate, startTime, endTime);
      const amount =
        currentRateCents != null
          ? calculateAmountCents(result.durationMinutes, currentRateCents)
          : null;
      const error =
        result.endAt.getTime() > nowMs
          ? "La salida todavía no pasó. Elegí un horario que ya haya finalizado."
          : null;
      return {
        durationMinutes: result.durationMinutes,
        crosses: result.crosses,
        amount,
        error,
      };
    } catch (e) {
      const code = e instanceof Error ? e.message : "";
      return {
        ...empty,
        error:
          code === "START_EQUALS_END"
            ? "La entrada y la salida no pueden ser iguales."
            : code === "INVALID_DURATION"
              ? "La jornada tiene que durar menos de 24 horas."
              : "Horario inválido.",
      };
    }
  }, [workDate, startTime, endTime, currentRateCents, today, nowMs]);

  const reasonTrimmed = reason.trim();

  function canContinue() {
    if (step === 0) return workDate <= today && workDate.length === 10;
    if (step === 1) return !computed.error && computed.durationMinutes > 0;
    if (step === 2) return reasonTrimmed.length > 0 && reasonTrimmed.length <= REASON_MAX;
    return Boolean(currentRateCents) && !computed.error;
  }

  const requestClose = useCallback(() => {
    if (success || !dirty) {
      onClose();
      return;
    }
    setConfirmExit(true);
  }, [success, dirty, onClose]);

  useEffect(() => {
    registerCloseRequest(requestClose);
    return () => registerCloseRequest(null);
  }, [registerCloseRequest, requestClose]);

  function goTo(next: number, dir: "forward" | "back") {
    setDirection(dir);
    setNowMs(Date.now());
    setStep(next);
  }

  function handleBack() {
    if (step === 0) {
      requestClose();
      return;
    }
    goTo(step - 1, "back");
  }

  function handleNext() {
    if (!canContinue() || pending) return;
    if (step < LAST_STEP) {
      goTo(step + 1, "forward");
      return;
    }
    handleSave();
  }

  function handleSave() {
    if (!currentRateCents) {
      toast.error("Configurá tu tarifa antes de guardar");
      return;
    }
    const payload = { workDate, startTime, endTime, reason: reasonTrimmed };
    const sig = JSON.stringify(payload);
    if (keyRef.current?.sig !== sig) {
      keyRef.current = { sig, key: crypto.randomUUID() };
    }
    const idempotencyKey = keyRef.current.key;
    const snapshot: SuccessState = {
      minutes: computed.durationMinutes,
      amount: computed.amount,
      workDate,
      startTime,
      endTime,
    };

    startTransition(async () => {
      const result = await createOvertimeEntryAction({
        ...payload,
        idempotencyKey,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      clear();
      keyRef.current = null;
      setSuccess(snapshot);
      try {
        navigator.vibrate?.(15);
      } catch {
        // noop
      }
    });
  }

  function registerAnother() {
    setSuccess(null);
    setReason("");
    setDirection("back");
    setStep(0);
  }

  const relative = relativeDayLabel(workDate, today);
  const dateLabel = relative ?? capitalize(formatShortDateDisplay(workDate));

  return (
    <>
      {success ? (
        <SuccessView
          result={success}
          today={today}
          onDone={onClose}
          onAnother={registerAnother}
        />
      ) : (
        <>
          <header className="shrink-0 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.5rem)] md:pt-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={requestClose}
                aria-label="Cerrar"
                className="-ml-2 flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-5" />
              </button>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">
                  Paso {step + 1} de {STEPS.length}
                </p>
                <p className="text-sm font-semibold">{STEPS[step]}</p>
              </div>
              <div className="size-11" aria-hidden />
            </div>
            <div className="mt-2 flex gap-1.5" aria-hidden>
              {STEPS.map((label, i) => (
                <span
                  key={label}
                  className={cn(
                    "h-1 flex-1 rounded-full transition-colors duration-300",
                    i <= step ? "bg-primary" : "bg-muted",
                  )}
                />
              ))}
            </div>
          </header>

          <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-2">
            <div
              key={step}
              className={cn(
                "animate-in fade-in-0",
                direction === "forward"
                  ? "slide-in-from-right-2"
                  : "slide-in-from-left-2",
              )}
            >
              {step === 0 && (
                <DateStep today={today} value={workDate} onChange={setWorkDate} />
              )}

              {step === 1 && (
                <TimeStep
                  start={startTime}
                  end={endTime}
                  onStartChange={setStartTime}
                  onEndChange={setEndTime}
                  durationMinutes={computed.durationMinutes}
                  durationLabel={formatDuration(computed.durationMinutes)}
                  crosses={computed.crosses}
                  error={computed.error}
                />
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-semibold tracking-tight">
                    ¿Cuál fue el motivo?
                  </h2>
                  <div className="space-y-1.5">
                    <Textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={REASON_MAX}
                      rows={5}
                      aria-label="Motivo de las horas extras"
                      className="min-h-36 resize-none rounded-xl"
                    />
                    <p className="text-right text-xs text-muted-foreground tabular-nums">
                      {reasonTrimmed.length}/{REASON_MAX}
                    </p>
                  </div>
                  {suggestions.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground">
                        Usados antes
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {suggestions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setReason(s)}
                            className={cn(
                              "max-w-full truncate rounded-full border px-3.5 py-2 text-sm transition-colors active:scale-95",
                              reasonTrimmed === s
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border bg-card hover:bg-muted",
                            )}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <h2 className="text-2xl font-semibold tracking-tight">
                    Revisá y guardá
                  </h2>
                  <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5 text-center">
                    <p className="text-xs font-medium text-muted-foreground">
                      Importe estimado
                    </p>
                    <p className="mt-1 text-4xl font-semibold tracking-tight text-primary tabular-nums">
                      {computed.amount != null
                        ? formatCurrencyARS(computed.amount)
                        : "—"}
                    </p>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {formatDuration(computed.durationMinutes)}
                      {currentRateCents != null
                        ? ` · ${formatCurrencyARS(currentRateCents)} / h`
                        : ""}
                    </p>
                  </div>

                  <dl className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                    <SummaryRow
                      label="Fecha"
                      value={capitalize(formatLongDateDisplay(workDate))}
                      onEdit={() => goTo(0, "back")}
                    />
                    <SummaryRow
                      label="Horario"
                      value={`${startTime} → ${endTime}`}
                      note={computed.crosses ? "Termina al día siguiente" : undefined}
                      onEdit={() => goTo(1, "back")}
                    />
                    <SummaryRow
                      label="Motivo"
                      value={reasonTrimmed}
                      clamp
                      onEdit={() => goTo(2, "back")}
                    />
                  </dl>

                  {!currentRateCents && (
                    <p
                      role="alert"
                      className="rounded-xl border border-warning/40 bg-warning/10 px-3.5 py-3 text-sm text-warning"
                    >
                      No hay tarifa vigente. Configurala en tu perfil antes de
                      guardar.
                    </p>
                  )}
                </div>
              )}
            </div>
          </main>

          <footer
            className={cn(
              "shrink-0 border-t border-border bg-background px-4 pt-3",
              keyboardOpen
                ? "pb-3"
                : "pb-[calc(env(safe-area-inset-bottom)+0.75rem)]",
            )}
          >
            {!keyboardOpen && (
              <div className="mb-2.5 flex h-5 items-center justify-between gap-3 text-xs text-muted-foreground">
                <span className="min-w-0 truncate">
                  {step === 0
                    ? "Elegí el día de la jornada"
                    : step === 1
                      ? dateLabel
                      : `${dateLabel} · ${startTime}–${endTime}`}
                </span>
                {step >= 2 && computed.amount != null ? (
                  <span className="shrink-0 font-semibold text-foreground tabular-nums">
                    {formatCurrencyARS(computed.amount)}
                  </span>
                ) : null}
              </div>
            )}
            <div className="grid grid-cols-[1fr_1.7fr] gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full [&_svg]:size-5"
                disabled={pending}
                onClick={handleBack}
              >
                {step === 0 ? (
                  "Cancelar"
                ) : (
                  <>
                    <ChevronLeft className="size-5" />
                    Atrás
                  </>
                )}
              </Button>
              <Button
                type="button"
                size="lg"
                className="w-full [&_svg]:size-5"
                disabled={!canContinue() || pending}
                onClick={handleNext}
              >
                {step < LAST_STEP ? (
                  <>
                    Continuar
                    <ChevronRight className="size-5" />
                  </>
                ) : pending ? (
                  <>
                    <Loader2 className="size-5 animate-spin" />
                    Guardando…
                  </>
                ) : (
                  "Guardar registro"
                )}
              </Button>
            </div>
          </footer>
        </>
      )}

      <AlertDialog open={confirmExit} onOpenChange={setConfirmExit}>
        <AlertDialogContent className="max-w-sm rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>¿Salir del registro?</AlertDialogTitle>
            <AlertDialogDescription>
              Guardamos tu avance en este dispositivo para que puedas retomarlo
              cuando quieras.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-col sm:space-x-0">
            <AlertDialogAction
              className="h-12 w-full bg-transparent text-destructive shadow-none hover:bg-destructive/10"
              onClick={() => {
                clear();
                onClose();
              }}
            >
              Descartar registro
            </AlertDialogAction>
            <AlertDialogAction
              className="h-12 w-full border border-input bg-background text-foreground hover:bg-accent"
              onClick={onClose}
            >
              Salir y guardar borrador
            </AlertDialogAction>
            <AlertDialogCancel className="h-12 w-full border-transparent bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground">
              Seguir editando
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function SuccessView({
  result,
  today,
  onDone,
  onAnother,
}: {
  result: SuccessState;
  today: string;
  onDone: () => void;
  onAnother: () => void;
}) {
  const relative = relativeDayLabel(result.workDate, today);
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-6 pt-[env(safe-area-inset-top)] text-center">
        <div className="flex size-20 animate-in items-center justify-center rounded-full bg-success/15 text-success zoom-in-95 fade-in-0">
          <Check className="size-10" strokeWidth={2.5} />
        </div>
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">
            Registro guardado
          </h2>
          <p className="text-sm text-muted-foreground">
            {relative ?? capitalize(formatShortDateDisplay(result.workDate))} ·{" "}
            {result.startTime}–{result.endTime}
          </p>
        </div>
        <div className="w-full max-w-xs rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">
            {formatDuration(result.minutes)}
          </p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-primary tabular-nums">
            {result.amount != null ? formatCurrencyARS(result.amount) : "—"}
          </p>
        </div>
      </div>
      <footer className="shrink-0 border-t border-border bg-background px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3">
        <div className="grid grid-cols-[1fr_1.7fr] gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            onClick={onAnother}
          >
            Registrar otra
          </Button>
          <Button type="button" size="lg" className="w-full" onClick={onDone}>
            Listo
          </Button>
        </div>
      </footer>
    </>
  );
}

function SummaryRow({
  label,
  value,
  note,
  clamp,
  onEdit,
}: {
  label: string;
  value: string;
  note?: string;
  clamp?: boolean;
  onEdit: () => void;
}) {
  return (
    <div className="flex items-start gap-3 px-4 py-3.5">
      <dt className="w-16 shrink-0 pt-0.5 text-sm text-muted-foreground">
        {label}
      </dt>
      <dd className="min-w-0 flex-1">
        <p
          className={cn(
            "break-words text-sm font-medium",
            clamp && "line-clamp-4",
          )}
        >
          {value}
        </p>
        {note ? <p className="mt-0.5 text-xs text-warning">{note}</p> : null}
      </dd>
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Editar ${label.toLowerCase()}`}
        className="-mr-2 flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Pencil className="size-4" />
      </button>
    </div>
  );
}
