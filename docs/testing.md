# Testing — Horas+

## Unitarias

```bash
pnpm test:unit
```

Cubren duración, medianoche, dinero, redondeo, usernames y formatos.

## Integración

Requieren base Supabase de pruebas con migraciones aplicadas. No ejecutar tests destructivos contra producción.

## E2E

```bash
pnpm test:e2e
```

Smoke de login y viewports. Flujos completos requieren credenciales de prueba configuradas.

## Manual en dispositivos

Instalación PWA iOS/Android, teclado virtual, safe areas y standalone deben verificarse en hardware real. No afirmar pruebas en dispositivos físicos si no se realizaron.
