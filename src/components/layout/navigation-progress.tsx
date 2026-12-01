"use client";

import { usePathname, useSearchParams } from "next/navigation";

/**
 * Barra superior sutil al cambiar de ruta.
 * Se remonta con la URL para disparar la animación CSS una sola vez.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const key = `${pathname}?${searchParams.toString()}`;

  return (
    <div
      key={key}
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden"
    >
      <div className="nav-progress-bar h-full bg-primary" />
    </div>
  );
}
