/**
 * Evita open redirects: solo permite rutas relativas internas
 * que empiecen con "/" y no con "//".
 */
export function safeRedirectPath(
  candidate: string | null | undefined,
  fallback = "/inicio",
): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  // Bloquear protocol-relative y esquemas embebidos
  if (trimmed.includes("://") || trimmed.toLowerCase().startsWith("/\\")) {
    return fallback;
  }
  return trimmed;
}
