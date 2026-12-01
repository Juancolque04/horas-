import { z } from "zod";
import { PASSWORD_MIN, USERNAME_MAX, USERNAME_MIN } from "@/config/app";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(USERNAME_MIN, `Mínimo ${USERNAME_MIN} caracteres`)
  .max(USERNAME_MAX, `Máximo ${USERNAME_MAX} caracteres`)
  .regex(
    /^[a-z0-9._-]+$/,
    "Solo letras, números, puntos, guiones y guiones bajos",
  );

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres`)
  .max(128, "La contraseña es demasiado larga");

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1, "Ingresá tu contraseña"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Ingresá tu contraseña actual"),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Confirmá la nueva contraseña"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export const firstPasswordSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Confirmá la nueva contraseña"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export const createUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Ingresá el nombre completo")
    .max(120, "Nombre demasiado largo"),
  username: usernameSchema,
  role: z.enum(["USER", "ADMIN"]),
  isActive: z.boolean().default(true),
  temporaryPassword: passwordSchema.optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
