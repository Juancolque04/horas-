# Arquitectura — Horas+

Monorepo único Next.js App Router.

## Capas

- `src/app`: rutas, layouts, manifest, SW entry
- `src/components`: UI y layout compartido
- `src/features`: dominio (auth, overtime, payments, rates, admin, exports, statistics)
- `src/lib`: supabase, auth, money, dates, validations, security
- `supabase/migrations`: esquema + RLS + funciones autoritativas

## Principios

- Server Components por defecto; Client Components solo para interactividad.
- Cálculos económicos autoritativos en PostgreSQL / server actions.
- Sin API REST completa: Server Actions + pocos Route Handlers (exportaciones).
- Sesión vía `@supabase/ssr` + `proxy.ts` para refresh de cookies.
- `cacheComponents` desactivado: datos personales autenticados.
