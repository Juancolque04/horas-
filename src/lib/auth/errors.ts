/** Mensajes genéricos en español (AR). No enumerar existencia de usuarios. */

export const AUTH_ERRORS = {
  loginFailed:
    "No pudimos iniciar sesión. Revisá tu usuario y contraseña e intentá de nuevo.",
  rateLimited:
    "Demasiados intentos. Esperá un momento e intentá de nuevo.",
  inactive:
    "No pudimos iniciar sesión. Revisá tu usuario y contraseña e intentá de nuevo.",
  sessionRequired: "Tenés que iniciar sesión para continuar.",
  inactiveAccount: "Tu cuenta está desactivada. Contactá a un administrador.",
  passwordChangeRequired: "Tenés que cambiar tu contraseña para continuar.",
  onboardingRequired: "Completá la configuración inicial para continuar.",
  adminRequired: "No tenés permiso para acceder a esta sección.",
  generic: "Ocurrió un error. Intentá de nuevo.",
  passwordMismatch: "Las contraseñas no coinciden.",
  weakPassword: "La nueva contraseña no cumple los requisitos.",
  currentPasswordWrong: "La contraseña actual no es correcta.",
} as const;

export function mapAuthErrorMessage(raw?: string | null): string {
  void raw;
  // Siempre genérico para no filtrar información.
  return AUTH_ERRORS.loginFailed;
}
