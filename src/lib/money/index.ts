/**
 * Money helpers using integer cents. Never use JS floats as source of truth.
 * Rounding policy: half-up for positive amounts to the nearest cent.
 */

export function pesosToCents(pesos: number): number {
  if (!Number.isFinite(pesos)) {
    throw new Error("Invalid amount");
  }
  return Math.round(pesos * 100);
}

export function centsToPesos(cents: number): number {
  return cents / 100;
}

/**
 * amount = durationMinutes * rateCents / 60
 * Uses integer arithmetic with half-up rounding.
 */
export function calculateAmountCents(
  durationMinutes: number,
  hourlyRateCents: number,
): number {
  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes <= 0 ||
    !Number.isInteger(hourlyRateCents) ||
    hourlyRateCents <= 0
  ) {
    throw new Error("Invalid duration or rate");
  }

  const numerator = BigInt(durationMinutes) * BigInt(hourlyRateCents);
  const quotient = numerator / 60n;
  const remainder = numerator % 60n;
  // half-up: remainder >= 30 → round up
  return Number(remainder >= 30n ? quotient + 1n : quotient);
}

export function formatCurrencyARS(cents: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(centsToPesos(cents));
}

/** Parsea texto en formato argentino ("8.500,50", "8500,5", "8500") a pesos. */
export function parsePesosInput(value: string): number | null {
  const cleaned = value.trim().replace(/\$/g, "").replace(/\s/g, "");
  if (!cleaned) return null;

  let normalized = cleaned;
  if (normalized.includes(",") && normalized.includes(".")) {
    normalized = normalized.replace(/\./g, "").replace(",", ".");
  } else if (normalized.includes(",")) {
    normalized = normalized.replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(normalized)) {
    normalized = normalized.replace(/\./g, "");
  }

  const pesos = Number(normalized);
  if (!Number.isFinite(pesos)) return null;
  return pesos;
}

/**
 * Máscara de escritura es-AR: miles con punto y decimales con coma.
 * Devuelve el texto a mostrar y el valor numérico en pesos (o null si vacío/inválido).
 */
export function maskPesosInput(raw: string): {
  display: string;
  pesos: number | null;
} {
  let s = raw.replace(/[^\d,]/g, "");
  const commaIndex = s.indexOf(",");
  if (commaIndex !== -1) {
    const intPart = s.slice(0, commaIndex);
    const decPart = s.slice(commaIndex + 1).replace(/,/g, "").slice(0, 2);
    s = `${intPart},${decPart}`;
  }

  if (!s || s === ",") {
    return { display: "", pesos: null };
  }

  const [intRaw = "", decRaw] = s.split(",");
  const intDigits = intRaw.replace(/\D/g, "");
  const hasComma = s.includes(",");
  const intNormalized =
    intDigits.replace(/^0+(?=\d)/, "") || (hasComma || intDigits === "0" ? "0" : "");

  if (!intNormalized && !hasComma) {
    return { display: "", pesos: null };
  }

  const intFormatted = intNormalized.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const display = hasComma ? `${intFormatted},${decRaw ?? ""}` : intFormatted;
  return { display, pesos: parsePesosInput(display) };
}
