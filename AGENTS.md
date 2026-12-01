<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Horas+ — reglas para agentes

## Privacidad (no negociable)

Los administradores **nunca** pueden acceder a información laboral de otros usuarios:

- horas extras
- motivos
- tarifas
- ganancias
- cobros
- estadísticas laborales
- auditorías personales ajenas

No crear políticas RLS, vistas, funciones ni endpoints que permitan ese acceso por rol ADMIN.

## Stack

Next.js App Router, TypeScript strict, Supabase, Tailwind, Server Actions. Sin Prisma, Express ni backend separado.

## Calidad

- UI en español argentino
- Código/archivos en inglés
- Validar en servidor con Zod
- Cálculos monetarios autoritativos (centavos / SQL)
- Zona horaria: America/Argentina/Tucuman
- No mockear datos de producción
- No deshabilitar RLS para “arreglar” permisos
- No exponer `SUPABASE_SECRET_KEY`
