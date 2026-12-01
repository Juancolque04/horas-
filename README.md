# Horas+

PWA de control personal de horas extras laborales.

Registrá jornadas, calculá importes con tarifas históricas, marcá cobros desde **Mis horas** y exportá tu información. Pensada para 2–10 usuarios, con privacidad estricta: un administrador gestiona cuentas, pero **nunca** puede ver horas, tarifas, motivos ni cobros de otras personas.

## Stack

- Next.js 16 (App Router) + TypeScript strict
- Tailwind CSS 4 + UI estilo shadcn/ui
- Supabase Auth + PostgreSQL + RLS
- Serwist (PWA)
- Vitest + Playwright
- Vercel + GitHub Actions

## Requisitos

- Node.js 20.9+ (recomendado 22 LTS)
- pnpm 10+
- Proyecto Supabase

## Instalación local

```bash
pnpm install
cp .env.example .env.local
# Completar variables de Supabase
pnpm dev
```

## Variables de entorno

Ver `.env.example`:

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | anon / publishable (cliente) |
| `SUPABASE_SECRET_KEY` | service role (**solo servidor**) |
| `AUTH_INTERNAL_DOMAIN` | `horas-plus.invalid` |
| `NEXT_PUBLIC_APP_URL` | URL pública de la app |

El login usa nombre de usuario. Internamente se convierte a `usuario@horas-plus.invalid`.

## Supabase

1. Crear proyecto.
2. Deshabilitar registro público en Auth.
3. Configurar Site URL y Redirect URLs.
4. Aplicar migraciones (`pnpm exec supabase db push` o SQL Editor).
5. Crear el primer admin: `pnpm bootstrap:admin`.
6. Verificar RLS (`docs/security.md`, `docs/database.md`).

## Scripts

```bash
pnpm dev
pnpm build
pnpm start
pnpm lint
pnpm typecheck
pnpm test
pnpm bootstrap:admin
```

## Despliegue

Guía completa desde cero (GitHub + Supabase + Vercel):

👉 [`docs/deployment.md`](docs/deployment.md)

## Privacidad

- Cada usuario solo ve sus propios datos laborales.
- ADMIN no tiene bypass RLS sobre horas/tarifas/cobros ajenos.
- Privacidad a nivel aplicación/RLS; no es cifrado E2E frente a dueños de infraestructura.

## Limitaciones v1

- Sin registro offline ni sync.
- Sin pagos parciales ni tarifas por feriado.
- Sin push notifications.
- Rate limiting adicional es best-effort en serverless; Supabase Auth es la defensa principal.

## Documentación

- `docs/architecture.md`
- `docs/database.md`
- `docs/security.md`
- `docs/deployment.md`
- `docs/testing.md`
- `AGENTS.md`
