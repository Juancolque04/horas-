import { APP_TIMEZONE } from "@/config/app";

const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  timeZone: APP_TIMEZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const longDateFormatter = new Intl.DateTimeFormat("es-AR", {
  timeZone: APP_TIMEZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("es-AR", {
  timeZone: APP_TIMEZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
});

const weekdayShortFormatter = new Intl.DateTimeFormat("es-AR", {
  timeZone: APP_TIMEZONE,
  weekday: "short",
});

const monthShortFormatter = new Intl.DateTimeFormat("es-AR", {
  timeZone: APP_TIMEZONE,
  month: "short",
});

const timeFormatter = new Intl.DateTimeFormat("es-AR", {
  timeZone: APP_TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function getTodayLocalDate(now = new Date()): string {
  return formatLocalDateISO(now);
}

export function formatLocalDateISO(date: Date): string {
  const parts = Object.fromEntries(
    partsFormatter.formatToParts(date).map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function formatDateDisplay(date: string | Date): string {
  const d = typeof date === "string" ? parseLocalDate(date) : date;
  return dateFormatter.format(d);
}

export function formatLongDateDisplay(date: string | Date): string {
  const d = typeof date === "string" ? parseLocalDate(date) : date;
  return longDateFormatter.format(d);
}

const monthYearFormatter = new Intl.DateTimeFormat("es-AR", {
  timeZone: APP_TIMEZONE,
  month: "long",
  year: "numeric",
});

/** Ej.: "Diciembre 2026" */
export function formatMonthYear(date: string | Date): string {
  const d = typeof date === "string" ? parseLocalDate(date) : date;
  const text = monthYearFormatter.format(d).replace(" de ", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Ej.: "mar, 1 dic" */
export function formatShortDateDisplay(date: string | Date): string {
  const d = typeof date === "string" ? parseLocalDate(date) : date;
  return shortDateFormatter.format(d).replace(/\./g, "");
}

/** Ej.: "mar" */
export function formatWeekdayShort(date: string | Date): string {
  const d = typeof date === "string" ? parseLocalDate(date) : date;
  return weekdayShortFormatter.format(d).replace(/\./g, "");
}

/** Ej.: "dic" */
export function formatMonthShort(date: string | Date): string {
  const d = typeof date === "string" ? parseLocalDate(date) : date;
  return monthShortFormatter.format(d).replace(/\./g, "");
}

export function formatTimeDisplay(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return timeFormatter.format(d);
}

/** Parse YYYY-MM-DD as a civil date at noon UTC to avoid DST edge issues when formatting. */
export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) throw new Error("Invalid date");
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

/**
 * Convert local civil date + HH:mm in America/Argentina/Tucuman to a real Instant (UTC Date).
 * Argentina has no DST (UTC-3 fixed).
 */
export function localDateTimeToUtc(
  workDate: string,
  timeHHmm: string,
  dayOffset = 0,
): Date {
  const [year, month, day] = workDate.split("-").map(Number);
  const [hour, minute] = timeHHmm.split(":").map(Number);
  if (
    [year, month, day, hour, minute].some((n) => Number.isNaN(n)) ||
    hour === undefined ||
    minute === undefined
  ) {
    throw new Error("Invalid local date/time");
  }

  const base = Date.UTC(year!, month! - 1, day!, hour, minute, 0) + dayOffset * 86_400_000;
  // America/Argentina/Tucuman is UTC-3 year-round
  return new Date(base + 3 * 60 * 60 * 1000);
}

export function calculateDurationMinutes(
  startAt: Date,
  endAt: Date,
): number {
  const minutes = Math.round((endAt.getTime() - startAt.getTime()) / 60_000);
  return minutes;
}

export function crossesMidnight(startHHmm: string, endHHmm: string): boolean {
  return endHHmm < startHHmm;
}

export function buildStartEnd(
  workDate: string,
  startHHmm: string,
  endHHmm: string,
): { startAt: Date; endAt: Date; crosses: boolean; durationMinutes: number } {
  if (startHHmm === endHHmm) {
    throw new Error("START_EQUALS_END");
  }
  const crosses = crossesMidnight(startHHmm, endHHmm);
  const startAt = localDateTimeToUtc(workDate, startHHmm, 0);
  const endAt = localDateTimeToUtc(workDate, endHHmm, crosses ? 1 : 0);
  const durationMinutes = calculateDurationMinutes(startAt, endAt);
  if (durationMinutes <= 0 || durationMinutes >= 24 * 60) {
    throw new Error("INVALID_DURATION");
  }
  return { startAt, endAt, crosses, durationMinutes };
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return h === 1 ? "1 hora" : `${h} horas`;
  return `${h} h ${m} min`;
}

export function greetingForHour(hour: number): string {
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

export function getLocalHour(now = new Date()): number {
  const parts = Object.fromEntries(
    partsFormatter.formatToParts(now).map((p) => [p.type, p.value]),
  );
  return Number(parts.hour);
}

export function addDaysISO(isoDate: string, days: number): string {
  const d = parseLocalDate(isoDate);
  d.setUTCDate(d.getUTCDate() + days);
  return formatLocalDateISO(d);
}

export function startOfMonthISO(isoDate: string): string {
  const [y, m] = isoDate.split("-");
  return `${y}-${m}-01`;
}

export function endOfMonthISO(isoDate: string): string {
  const [y, m] = isoDate.split("-").map(Number);
  const last = new Date(Date.UTC(y!, m!, 0, 12));
  return formatLocalDateISO(last);
}
