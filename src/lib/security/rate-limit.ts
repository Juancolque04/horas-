/**
 * Rate limit best-effort (sliding window en memoria).
 *
 * En serverless (Vercel, etc.) el Map no se comparte entre instancias ni
 * sobrevive a cold starts. En producción confiar en:
 * 1) Rate limits nativos de Supabase Auth
 * 2) (Opcional) tabla `auth_rate_limits` vía admin client — ver SQL abajo
 *
 * Este helper falla cerrado: si se supera el umbral, deniega el intento.
 */

type WindowEntry = {
  timestamps: number[];
};

const store = new Map<string, WindowEntry>();

export type RateLimitOptions = {
  /** Máximo de intentos en la ventana */
  limit: number;
  /** Ventana en milisegundos */
  windowMs: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
};

const DEFAULT_LOGIN: RateLimitOptions = {
  limit: 8,
  windowMs: 15 * 60 * 1000,
};

function prune(entry: WindowEntry, now: number, windowMs: number) {
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions = DEFAULT_LOGIN,
): RateLimitResult {
  const now = Date.now();
  const entry = store.get(key) ?? { timestamps: [] };
  prune(entry, now, options.windowMs);

  if (entry.timestamps.length >= options.limit) {
    const oldest = entry.timestamps[0] ?? now;
    store.set(key, entry);
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: Math.max(0, options.windowMs - (now - oldest)),
    };
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  return {
    allowed: true,
    remaining: Math.max(0, options.limit - entry.timestamps.length),
    retryAfterMs: 0,
  };
}

export function resetRateLimit(key: string) {
  store.delete(key);
}

/**
 * SQL sugerido para producción (ventana deslizante en DB):
 *
 * ```sql
 * CREATE TABLE IF NOT EXISTS public.auth_rate_limits (
 *   key text PRIMARY KEY,
 *   attempts integer NOT NULL DEFAULT 0,
 *   window_started_at timestamptz NOT NULL DEFAULT now(),
 *   updated_at timestamptz NOT NULL DEFAULT now()
 * );
 * -- Sin RLS para clientes; solo service role.
 * ```
 */
