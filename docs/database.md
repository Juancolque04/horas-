# Horas+ — Base de datos

Esquema PostgreSQL (Supabase) para el control personal de horas extras.

## Zona horaria

- **Zona de la aplicación:** `America/Argentina/Tucuman` (UTC−3 todo el año, sin DST).
- **`timestamptz`** (`start_at`, `end_at`, `created_at`, etc.): se guardan en UTC. El cliente convierte fecha civil + hora local → instante UTC antes de llamar a las RPC.
- **`date`** (`work_date`, `payment_date`, `effective_from`): fechas civiles en la zona de la app, no “días UTC”.
- La base **no** interpreta `HH:mm` local; eso vive en el cliente (`src/lib/dates`).

## Privacidad (regla clave)

Los administradores **no** pueden leer ni escribir datos laborales de otros usuarios (`hourly_rates`, `overtime_entries`, `payments`, `payment_entries`, `personal_audit_logs`) a través de RLS. No hay bypass admin sobre esos datos. El rol ADMIN solo gestiona perfiles (activar, rol, nombre) y ve `admin_audit_logs`.

## Enums

| Enum | Valores |
|------|---------|
| `user_role` | `USER`, `ADMIN` |
| `payment_status` | `ACTIVE`, `REVERSED` |
| `theme_preference` | `light`, `dark`, `system` |

## Tablas

### `profiles`

Perfil 1:1 con `auth.users`.

| Columna | Notas |
|---------|--------|
| `username` | `citext` único, 3–32 chars, `^[a-z0-9._-]+$` |
| `role`, `is_active`, `must_change_password` | Privilegiadas: no actualizables por el cliente (privilegios de columna + trigger) |
| Cliente puede actualizar | `full_name`, `theme_preference`, `onboarding_completed` |

### `hourly_rates`

Historial de tarifas por usuario. `UNIQUE (user_id, effective_from)`. Solo `INSERT`/`SELECT` del dueño (sin update/delete).

### `overtime_entries`

Horas extras con snapshot de tarifa y monto.

- `duration_minutes`: 1..1439  
- Exclusion constraint (GiST): sin solapes de `tstzrange(start_at, end_at, '[)')` si `deleted_at IS NULL`  
- Soft delete: `deleted_at`  
- Escrituras solo vía funciones RPC  

### `payments` / `payment_entries`

Pago agrupa entradas pendientes. FKs compuestos garantizan mismo `user_id`. Índice parcial: una asociación activa por `overtime_entry_id` (`released_at IS NULL`). Reversión marca `REVERSED` y libera asociaciones.

### Auditoría

- `personal_audit_logs`: acciones del dueño sobre sus datos  
- `admin_audit_logs`: acciones admin sobre perfiles  

## Helpers de auth

| Función | Uso |
|---------|-----|
| `is_active_user()` | Activo y `must_change_password = false` |
| `is_active_account()` | Solo `is_active` |
| `current_user_role()` / `is_admin()` | Rol; admin exige activo |

Todas son `SECURITY DEFINER` con `search_path = pg_catalog, public` para evitar recursión RLS.

## RPC principales

| Función | Descripción |
|---------|-------------|
| `get_applicable_rate(user_id, date)` | Última tarifa con `effective_from <= date` (solo propia) |
| `create_overtime_entry(...)` | Calcula duración y monto; idempotencia opcional |
| `update_overtime_entry(...)` | Solo pendientes (sin pago activo, no borradas) |
| `soft_delete_overtime_entry(id)` | Soft delete si pendiente |
| `create_payment_for_entries(ids[], date, notes, key)` | Transacción atómica; falla si alguna ya está pagada |
| `reverse_payment(id, reason)` | Revierte y libera entradas |
| `complete_password_change()` | Pone `must_change_password = false` |
| `admin_set_user_active` / `admin_set_user_role` / `admin_update_full_name` | Admin; protege al último admin activo |

### Redondeo de monto

Half-up para positivos:

```sql
round((duration_minutes::numeric * rate_cents::numeric) / 60.0, 0)
```

## Migraciones

1. `20260101000000_init.sql` — extensiones, enums, tablas, índices, grants de columna  
2. `20260101000001_rls_and_functions.sql` — RLS, helpers, RPC  

Aplicar con Supabase CLI: `supabase db push` o `supabase migration up`.

## Provisioning de perfiles

No hay trigger automático `auth.users → profiles`. Los perfiles se crean con **service role** (script/admin) al dar de alta usuarios. El signup público está deshabilitado en `config.toml`.
