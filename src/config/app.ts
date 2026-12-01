export const APP_NAME = "Horas+";
export const APP_DESCRIPTION =
  "Control personal de horas extras laborales. Registrá, calculá y cobrá con claridad.";
export const APP_TIMEZONE = "America/Argentina/Tucuman";
export const APP_LOCALE = "es-AR";
export const APP_CURRENCY = "ARS";
export const AUTH_INTERNAL_DOMAIN =
  process.env.AUTH_INTERNAL_DOMAIN ?? "horas-plus.invalid";

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 32;
export const PASSWORD_MIN = 6;
export const REASON_MAX = 500;

/** Max hourly rate in ARS cents: $1.000.000/h */
export const MAX_HOURLY_RATE_CENTS = 100_000_000;
/** Min hourly rate in ARS cents: $1 */
export const MIN_HOURLY_RATE_CENTS = 100;

export const MAX_DURATION_MINUTES = 24 * 60 - 1;
