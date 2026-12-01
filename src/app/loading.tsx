import { AppSplash } from "@/components/shared/app-splash";

/**
 * Fallback raíz: se muestra apenas llega el primer byte, mientras los layouts
 * protegidos resuelven sesión/perfil en el servidor (evita pantalla en blanco/negra).
 */
export default function RootLoading() {
  return <AppSplash />;
}
