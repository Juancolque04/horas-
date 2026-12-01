import { Logo } from "@/components/shared/logo";

/**
 * Pantalla de carga a pantalla completa (arranque de la app / primer render).
 * Debe verse igual que `public/launch.html` para que la transición sea continua.
 */
export function AppSplash() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-background px-6 pb-safe pt-safe"
    >
      <Logo size="xl" showWordmark={false} />
      <div
        aria-hidden
        className="relative h-[3px] w-28 overflow-hidden rounded-full bg-secondary"
      >
        <div className="splash-bar absolute inset-y-0 left-0 w-2/5 rounded-full bg-primary" />
      </div>
      <span className="sr-only">Cargando Horas+…</span>
    </div>
  );
}
