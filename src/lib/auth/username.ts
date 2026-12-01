import { AUTH_INTERNAL_DOMAIN } from "@/config/app";
import { usernameSchema } from "@/lib/validations/auth";

export function normalizeUsername(username: string): string {
  return usernameSchema.parse(username);
}

export function usernameToEmail(username: string): string {
  const normalized = normalizeUsername(username);
  return `${normalized}@${AUTH_INTERNAL_DOMAIN}`;
}

export function emailToUsername(email: string): string | null {
  const suffix = `@${AUTH_INTERNAL_DOMAIN}`;
  if (!email.toLowerCase().endsWith(suffix)) return null;
  return email.slice(0, -suffix.length).toLowerCase();
}
