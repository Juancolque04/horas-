/**
 * Crea el primer administrador de Horas+ de forma idempotente.
 * Uso: pnpm bootstrap:admin
 *
 * Requiere .env.local con NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SECRET_KEY.
 */
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { randomBytes } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const path = resolve(process.cwd(), ".env.local");
  if (!existsSync(path)) return;
  const content = readFileSync(path, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx);
    const value = trimmed.slice(idx + 1);
    if (!process.env[key]) process.env[key] = value;
  }
}

function normalizeUsername(username: string) {
  const value = username.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,32}$/.test(value)) {
    throw new Error(
      "Usuario inválido: 3-32 chars, letras, números, . _ -",
    );
  }
  return value;
}

async function main() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const domain = process.env.AUTH_INTERNAL_DOMAIN ?? "horas-plus.invalid";

  if (!url || !secret) {
    throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY");
  }

  const rl = createInterface({ input, output });
  const fullName = (await rl.question("Nombre y apellido: ")).trim();
  const username = normalizeUsername(await rl.question("Nombre de usuario: "));
  const passwordInput = (
    await rl.question(
      "Contraseña (vacío = generar segura, mín. 6): ",
    )
  ).trim();
  rl.close();

  const password =
    passwordInput.length >= 6
      ? passwordInput
      : randomBytes(18).toString("base64url");

  const admin = createClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const email = `${username}@${domain}`;

  const { data: existingProfiles } = await admin
    .from("profiles")
    .select("id, username, role")
    .eq("username", username)
    .maybeSingle();

  if (existingProfiles) {
    console.log(`Ya existe el usuario @${username}. No se realizaron cambios.`);
    process.exit(0);
  }

  const { data: created, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username, full_name: fullName },
  });

  if (authError || !created.user) {
    throw authError ?? new Error("No se pudo crear el usuario en Auth");
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    username,
    full_name: fullName,
    role: "ADMIN",
    is_active: true,
    must_change_password: true,
    onboarding_completed: false,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    throw profileError;
  }

  console.log("\nAdministrador creado correctamente.");
  console.log(`Usuario: ${username}`);
  console.log(`Contraseña temporal: ${password}`);
  console.log(
    "\nEsta contraseña no se vuelve a mostrar. El admin deberá cambiarla al ingresar.",
  );
}

main().catch((error) => {
  console.error("Error:", error instanceof Error ? error.message : error);
  process.exit(1);
});
