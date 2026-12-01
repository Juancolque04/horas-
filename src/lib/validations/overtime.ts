import { z } from "zod";
import { REASON_MAX } from "@/config/app";

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const overtimeEntrySchema = z
  .object({
    workDate: z.string().regex(dateRegex, "Fecha inválida"),
    startTime: z.string().regex(timeRegex, "Hora de inicio inválida"),
    endTime: z.string().regex(timeRegex, "Hora de finalización inválida"),
    reason: z
      .string()
      .trim()
      .min(1, "El motivo es obligatorio")
      .max(REASON_MAX, `Máximo ${REASON_MAX} caracteres`),
    idempotencyKey: z.string().uuid().optional(),
  })
  .refine((data) => data.startTime !== data.endTime, {
    message: "La hora de inicio y finalización no pueden ser iguales",
    path: ["endTime"],
  });

export const overtimeUpdateSchema = overtimeEntrySchema;

export const overtimeFiltersSchema = z.object({
  from: z.string().regex(dateRegex).optional(),
  to: z.string().regex(dateRegex).optional(),
  status: z.enum(["all", "pending", "paid"]).default("all"),
  search: z.string().trim().max(200).optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type OvertimeEntryInput = z.infer<typeof overtimeEntrySchema>;
export type OvertimeFiltersInput = z.infer<typeof overtimeFiltersSchema>;
