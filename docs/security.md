# Seguridad y privacidad — Horas+

## Regla fundamental

Los administradores gestionan cuentas, pero **no** pueden leer ni modificar horas extras, tarifas, cobros, motivos ni estadísticas laborales de otros usuarios.

Esta garantía se aplica en:

- UI (ocultar paneles)
- Server Actions / Route Handlers
- Políticas RLS (sin bypass ADMIN en tablas laborales)

No es cifrado de extremo a extremo frente a operadores con acceso privilegiado a PostgreSQL.

## Secretos

- `SUPABASE_SECRET_KEY` solo en servidor
- Nunca `NEXT_PUBLIC_` para secretos
- Contraseñas solo en Supabase Auth

## Auth

- Login por username → email interno `@horas-plus.invalid`
- Sin registro público
- Cuentas inactivas no operan
- Reset administrativo con contraseña temporal de un solo uso

## Cabeceras

Configuradas en `next.config.ts`: frame deny, nosniff, referrer policy, permissions policy.
