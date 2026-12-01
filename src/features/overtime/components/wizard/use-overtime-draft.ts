"use client";

import { useCallback } from "react";

export type OvertimeDraft = {
  workDate: string;
  startTime: string;
  endTime: string;
  reason: string;
  step: number;
};

type StoredDraft = OvertimeDraft & { savedAt: number };

const TTL_MS = 12 * 60 * 60 * 1000;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function storageKey(scope: string) {
  return `horas-plus:overtime-draft:v1:${scope}`;
}

function isValid(value: unknown, today: string): value is StoredDraft {
  if (!value || typeof value !== "object") return false;
  const d = value as Partial<StoredDraft>;
  return (
    typeof d.workDate === "string" &&
    DATE_RE.test(d.workDate) &&
    d.workDate <= today &&
    typeof d.startTime === "string" &&
    TIME_RE.test(d.startTime) &&
    typeof d.endTime === "string" &&
    TIME_RE.test(d.endTime) &&
    typeof d.reason === "string" &&
    d.reason.length <= 500 &&
    typeof d.step === "number" &&
    typeof d.savedAt === "number" &&
    Date.now() - d.savedAt < TTL_MS
  );
}

/**
 * Borrador local del registro en curso: sobrevive a cierres accidentales,
 * al botón "atrás" del teléfono o a que el sistema cierre la PWA.
 * Se guarda por usuario y vence a las 12 h.
 */
export function useOvertimeDraft(scope: string) {
  const load = useCallback(
    (today: string): OvertimeDraft | null => {
      try {
        const raw = window.localStorage.getItem(storageKey(scope));
        if (!raw) return null;
        const parsed: unknown = JSON.parse(raw);
        if (!isValid(parsed, today)) {
          window.localStorage.removeItem(storageKey(scope));
          return null;
        }
        return {
          workDate: parsed.workDate,
          startTime: parsed.startTime,
          endTime: parsed.endTime,
          reason: parsed.reason,
          step: Math.min(Math.max(Math.trunc(parsed.step), 0), 3),
        };
      } catch {
        return null;
      }
    },
    [scope],
  );

  const save = useCallback(
    (draft: OvertimeDraft) => {
      try {
        const stored: StoredDraft = { ...draft, savedAt: Date.now() };
        window.localStorage.setItem(storageKey(scope), JSON.stringify(stored));
      } catch {
        // Storage lleno o bloqueado: el borrador es opcional.
      }
    },
    [scope],
  );

  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(storageKey(scope));
    } catch {
      // noop
    }
  }, [scope]);

  return { load, save, clear };
}
