import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createPaymentSchema = z.object({
  overtimeEntryIds: z
    .array(z.string().uuid())
    .min(1, "Seleccioná al menos una jornada"),
  paymentDate: z.string().regex(dateRegex, "Fecha de cobro inválida"),
  notes: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().uuid().optional(),
});

export const reversePaymentSchema = z.object({
  paymentId: z.string().uuid(),
  reversalReason: z
    .string()
    .trim()
    .min(3, "Indicá el motivo de la reversión")
    .max(500),
});

export const paymentRangePreviewSchema = z.object({
  from: z.string().regex(dateRegex),
  to: z.string().regex(dateRegex),
});

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type ReversePaymentInput = z.infer<typeof reversePaymentSchema>;
