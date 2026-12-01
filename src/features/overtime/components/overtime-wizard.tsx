"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  addDaysISO,
  buildStartEnd,
  crossesMidnight,
  formatDateDisplay,
  formatDuration,
  getTodayLocalDate,
} from "@/lib/dates";
import { formatCurrencyARS, calculateAmountCents } from "@/lib/money";
import { createOvertimeEntryAction, getReasonSuggestionsAction } from "../actions";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

type WizardProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentRateCents: number | null;
};

const STEPS = ["Fecha", "Horario", "Motivo", "Confirmar"] as const;

export function OvertimeWizard({
  open,
  onOpenChange,
  currentRateCents,
}: WizardProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const content = (
    <WizardBody
      open={open}
      onOpenChange={onOpenChange}
      currentRateCents={currentRateCents}
    />
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Registrar horas extras</DialogTitle>
            <DialogDescription>
              Completá los pasos para guardar una jornada.
            </DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[96dvh]">
        <DrawerHeader>
          <DrawerTitle>Registrar horas extras</DrawerTitle>
          <DrawerDescription>
            Completá los pasos para guardar una jornada.
          </DrawerDescription>
        </DrawerHeader>
        <div className="overflow-y-auto px-4 pb-6">{content}</div>
      </DrawerContent>
    </Drawer>
  );
}

function WizardBody({
  open,
  onOpenChange,
  currentRateCents,
}: WizardProps) {
  const today = getTodayLocalDate();
  const [step, setStep] = useState(0);
  const [workDate, setWorkDate] = useState(today);
  const [startTime, setStartTime] = useState("18:00");
  const [endTime, setEndTime] = useState("21:00");
  const [reason, setReason] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!open) return;
    void getReasonSuggestionsAction()
      .then(setSuggestions)
      .catch(() => undefined);
  }, [open]);

  const computed = useMemo(() => {
    try {
      const result = buildStartEnd(workDate, startTime, endTime);
      const amount =
        currentRateCents != null
          ? calculateAmountCents(result.durationMinutes, currentRateCents)
          : null;
      return { ...result, amount, error: null as string | null };
    } catch {
      return {
        durationMinutes: 0,
        crosses: crossesMidnight(startTime, endTime),
        amount: null,
        error: "Horario inválido",
        startAt: null,
        endAt: null,
      };
    }
  }, [workDate, startTime, endTime, currentRateCents]);

  function applyQuickDuration(hours: number) {
    const [h, m] = startTime.split(":").map(Number);
    const total = (h! * 60 + m! + hours * 60) % (24 * 60);
    const eh = String(Math.floor(total / 60)).padStart(2, "0");
    const em = String(total % 60).padStart(2, "0");
    setEndTime(`${eh}:${em}`);
  }

  function canContinue() {
    if (step === 0) return workDate <= today && workDate.length === 10;
    if (step === 1) return !computed.error && computed.durationMinutes > 0;
    if (step === 2) return reason.trim().length > 0 && reason.trim().length <= 500;
    return true;
  }

  function handleSave() {
    if (!currentRateCents) {
      toast.error("Configurá tu tarifa antes de guardar");
      return;
    }
    const idempotencyKey = crypto.randomUUID();
    startTransition(async () => {
      const result = await createOvertimeEntryAction({
        workDate,
        startTime,
        endTime,
        reason: reason.trim(),
        idempotencyKey,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSuccess(true);
      toast.success("Jornada guardada correctamente");
    });
  }

  if (success) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-success/15 text-success">
          <Check className="size-8" />
        </div>
        <div>
          <p className="text-lg font-semibold">Registro guardado</p>
          <p className="text-sm text-muted-foreground">
            {formatDuration(computed.durationMinutes)} ·{" "}
            {computed.amount != null ? formatCurrencyARS(computed.amount) : "—"}
          </p>
        </div>
        <div className="flex w-full gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => onOpenChange(false)}
          >
            Volver
          </Button>
          <Button
            className="flex-1"
            onClick={() => {
              setSuccess(false);
              setStep(0);
              setReason("");
            }}
          >
            Registrar otra
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>
            Paso {step + 1} de {STEPS.length}
          </span>
          <span>{STEPS[step]}</span>
        </div>
        <Progress value={((step + 1) / STEPS.length) * 100} />
      </div>

      {step === 0 && (
        <div className="space-y-4">
          <p className="text-base font-medium">¿Qué día trabajaste?</p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={workDate === today ? "default" : "outline"}
              onClick={() => setWorkDate(today)}
            >
              Hoy
            </Button>
            <Button
              type="button"
              variant={workDate === addDaysISO(today, -1) ? "default" : "outline"}
              onClick={() => setWorkDate(addDaysISO(today, -1))}
            >
              Ayer
            </Button>
          </div>
          <div className="space-y-2">
            <Label htmlFor="work-date">O elegí una fecha</Label>
            <Input
              id="work-date"
              type="date"
              max={today}
              value={workDate}
              onChange={(e) => setWorkDate(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">
              {formatDateDisplay(workDate)}
            </p>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <p className="text-base font-medium">¿En qué horario trabajaste?</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="start-time">Inicio</Label>
              <Input
                id="start-time"
                type="time"
                step={60}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-time">Finalización</Label>
              <Input
                id="end-time"
                type="time"
                step={60}
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4].map((h) => (
              <Button
                key={h}
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => applyQuickDuration(h)}
              >
                {h} h
              </Button>
            ))}
          </div>
          <div
            className={cn(
              "rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm",
              computed.error && "border-destructive/40 text-destructive",
            )}
          >
            {computed.error ? (
              computed.error
            ) : (
              <>
                Duración:{" "}
                <span className="font-medium">
                  {formatDuration(computed.durationMinutes)}
                </span>
                {computed.crosses && (
                  <span className="mt-1 block text-warning">
                    Finaliza al día siguiente
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-base font-medium">¿Cuál fue el motivo?</p>
          <div className="space-y-2">
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={500}
              rows={4}
            />
            <p className="text-right text-xs text-muted-foreground">
              {reason.trim().length}/500
            </p>
          </div>
          {suggestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Sugerencias
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <Button
                    key={s}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setReason(s)}
                  >
                    {s}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4 text-sm">
          <Row label="Fecha" value={formatDateDisplay(workDate)} />
          <Row label="Inicio" value={startTime} />
          <Row label="Finalización" value={endTime} />
          {computed.crosses && (
            <Row label="Nota" value="Finaliza al día siguiente" />
          )}
          <Row
            label="Duración"
            value={formatDuration(computed.durationMinutes)}
          />
          <Row label="Motivo" value={reason.trim()} />
          <Row
            label="Tarifa"
            value={
              currentRateCents != null
                ? `${formatCurrencyARS(currentRateCents)} / h`
                : "Sin tarifa"
            }
          />
          <Row
            label="Importe"
            value={
              computed.amount != null
                ? formatCurrencyARS(computed.amount)
                : "—"
            }
            emphasize
          />
          {!currentRateCents && (
            <p className="text-sm text-warning">
              No hay tarifa aplicable. Configurala en tu perfil antes de
              guardar.
            </p>
          )}
        </div>
      )}

      <div className="flex gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          disabled={step === 0 || pending}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
        >
          <ChevronLeft className="size-4" />
          Atrás
        </Button>
        {step < STEPS.length - 1 ? (
          <Button
            type="button"
            className="flex-1"
            disabled={!canContinue()}
            onClick={() => setStep((s) => s + 1)}
          >
            Continuar
            <ChevronRight className="size-4" />
          </Button>
        ) : (
          <Button
            type="button"
            className="flex-1"
            disabled={!canContinue() || pending || !currentRateCents}
            onClick={handleSave}
          >
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Guardando…
              </>
            ) : (
              "Guardar registro"
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          "max-w-[60%] text-right font-medium",
          emphasize && "text-base text-primary",
        )}
      >
        {value}
      </span>
    </div>
  );
}
