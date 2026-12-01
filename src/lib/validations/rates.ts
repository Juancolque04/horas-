import { z } from "zod";
import { MAX_HOURLY_RATE_CENTS, MIN_HOURLY_RATE_CENTS } from "@/config/app";

export const hourlyRateSchema = z.object({
  amountPesos: z
    .number({ error: "Ingresá un valor válido" })
    .positive("La tarifa debe ser mayor a cero")
    .max(MAX_HOURLY_RATE_CENTS / 100, "Tarifa fuera del límite permitido"),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
});

export function pesosToValidatedCents(pesos: number): number {
  const cents = Math.round(pesos * 100);
  if (cents < MIN_HOURLY_RATE_CENTS || cents > MAX_HOURLY_RATE_CENTS) {
    throw new Error("Tarifa fuera de límites");
  }
  return cents;
}

export type HourlyRateInput = z.infer<typeof hourlyRateSchema>;
