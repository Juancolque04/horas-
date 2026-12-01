# Despliegue de Horas+ (desde cero)

Guía para subir el proyecto a GitHub, configurar Supabase y publicarlo en Vercel.

## 0. Requisitos en tu PC

- Node.js 20.9+ (recomendado 22 LTS)
- pnpm 10+
- Cuenta en [GitHub](https://github.com)
- Cuenta en [Supabase](https://supabase.com)
- Cuenta en [Vercel](https://vercel.com)
- Git instalado ([git-scm.com](https://git-scm.com))

Comprobá:

```bash
node -v
pnpm -v
git --version
```

---

## 1. Preparar el repositorio local (Git)

En la carpeta del proyecto:

```bash
cd "C:\Users\Jdiaz\Desktop\Proyectos\Next js\Horas extras"

git init
git add .
git commit -m "Initial commit: Horas+ production ready"
git branch -M main
```

Importante:

- `.env.local` **no** se sube (está en `.gitignore`).
- Nunca subas `SUPABASE_SECRET_KEY` ni dumps de base de datos.

---

## 2. Crear el repo en GitHub y subir el código

1. Entrá a GitHub → **New repository**.
2. Nombre sugerido: `horas-plus`.
3. Dejalo **privado**.
4. No marques “Add README” (ya tenés uno).
5. Creá el repo y ejecutá (reemplazá `TU_USUARIO`):

```bash
git remote add origin https://github.com/TU_USUARIO/horas-plus.git
git push -u origin main
```

Si GitHub te pide autenticación, usá un Personal Access Token o GitHub CLI (`gh auth login`).

---

## 3. Crear el proyecto en Supabase

1. [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
2. Elegí región cercana (ej. South America si aparece).
3. Guardá la contraseña de la DB en un lugar seguro.
4. Esperá a que el proyecto quede listo.

### 3.1 Variables de API

En **Project Settings → API**:

- `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
- `anon` / `publishable` key → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `service_role` / `secret` key → `SUPABASE_SECRET_KEY` (**solo servidor**)

### 3.2 Auth (obligatorio)

En **Authentication → Providers / Settings**:

- Deshabilitá el registro público (`Enable sign ups` = off).
- Email auth habilitado (los usuarios se crean solo desde el panel admin / bootstrap).

En **Authentication → URL Configuration**:

- **Site URL**: `https://TU-APP.vercel.app` (la vas a completar después del primer deploy)
- **Redirect URLs**:
  - `https://TU-APP.vercel.app/**`
  - `http://localhost:3000/**` (opcional, para desarrollo)

### 3.3 Aplicar migraciones

Opción A — CLI (recomendada):

```bash
pnpm exec supabase login
pnpm exec supabase link --project-ref TU_PROJECT_REF
pnpm exec supabase db push
```

Opción B — SQL Editor:

1. Abrí `supabase/migrations/` en orden.
2. Ejecutá cada archivo `.sql` completo en el SQL Editor.

Archivos actuales:

1. `20260101000000_init.sql`
2. `20260101000001_rls_and_functions.sql`
3. `20260101000002_admin_force_password_change.sql`

### 3.4 Crear el primer administrador

Con las variables reales en `.env.local` (o exportadas en la terminal):

```bash
pnpm bootstrap:admin
```

Te va a pedir nombre, usuario y contraseña. Guarda esa contraseña.

---

## 4. Desplegar en Vercel

1. Entrá a [vercel.com](https://vercel.com) e iniciá sesión con GitHub.
2. **Add New… → Project** → importá `horas-plus`.
3. Configuración:
   - Framework: **Next.js**
   - Install Command: `pnpm install`
   - Build Command: `pnpm build`
   - Output: default
   - Node.js: **22.x**
4. En **Environment Variables** cargá:

| Nombre | Valor | Entornos |
|---|---|---|
| `NEXT_PUBLIC_APP_NAME` | `Horas+` | Production, Preview |
| `NEXT_PUBLIC_APP_URL` | `https://TU-APP.vercel.app` | Production |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto | Production, Preview |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | anon/publishable | Production, Preview |
| `SUPABASE_SECRET_KEY` | service_role/secret | Production, Preview |
| `AUTH_INTERNAL_DOMAIN` | `horas-plus.invalid` | Production, Preview |

5. Deploy.
6. Copiá la URL final (`https://….vercel.app`).
7. Volvé a Supabase y actualizá **Site URL** + **Redirect URLs** con esa URL.
8. En Vercel, actualizá `NEXT_PUBLIC_APP_URL` si cambió y redesplegá.

---

## 5. Checklist post-deploy

- [ ] Abrís la URL y carga `/login`
- [ ] Login con el admin creado
- [ ] Te pide cambiar contraseña (onboarding)
- [ ] Completás bienvenida + tarifa
- [ ] Registrás una hora extra
- [ ] Marcás cobro desde **Mis horas** (selección o “Cobrar período”)
- [ ] Creás un usuario desde Administración
- [ ] Verificás que un admin **no** ve horas/tarifas/cobros ajenos
- [ ] En el celular: “Agregar a pantalla de inicio” (PWA, requiere HTTPS)

---

## 6. Desarrollo local después del deploy

```bash
pnpm install
cp .env.example .env.local
# Completar con keys de Supabase (prod o proyecto local)
pnpm exec supabase start   # solo si usás Supabase local
pnpm dev
```

---

## 7. Costos y backups

- Vercel Hobby + Supabase Free suelen alcanzar para 2–10 usuarios.
- Revisá límites vigentes (pausas, storage, egress).
- Export Excel/PDF ≠ backup completo.
- Usá backups de Supabase / dump PostgreSQL.
- No subas dumps con datos personales a GitHub.

---

## 8. Seguridad operativa

- Nunca expongas `SUPABASE_SECRET_KEY` al cliente ni en el frontend.
- No habilites sign-up público.
- No deshabilites RLS “para probar”.
- Rotá la service role key si se filtró.
- Mantené el repo privado si hay datos sensibles de operación.
