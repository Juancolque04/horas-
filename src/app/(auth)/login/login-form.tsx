"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { usernameToEmail } from "@/lib/auth/username";
import { AUTH_ERRORS } from "@/lib/auth/errors";
import { loginSchema } from "@/lib/validations/auth";
import { postAuthPath } from "@/lib/auth/session-path";
import { safeRedirectPath } from "@/lib/security/safe-redirect";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const motivo = searchParams.get("motivo");
  const redirectTo = searchParams.get("redirect");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const username = String(form.get("username") ?? "");
    const password = String(form.get("password") ?? "");

    startTransition(async () => {
      const parsed = loginSchema.safeParse({ username, password });
      if (!parsed.success) {
        setError(AUTH_ERRORS.loginFailed);
        return;
      }

      try {
        const supabase = createClient();
        const email = usernameToEmail(parsed.data.username);
        const { data: authData, error: signInError } =
          await supabase.auth.signInWithPassword({
            email,
            password: parsed.data.password,
          });

        if (signInError || !authData.user) {
          console.error("login.signIn", signInError?.name ?? "unknown");
          setError(AUTH_ERRORS.loginFailed);
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authData.user.id)
          .maybeSingle();

        if (profileError || !profile || !profile.is_active) {
          await supabase.auth.signOut();
          setError(AUTH_ERRORS.loginFailed);
          return;
        }

        const destination =
          profile.must_change_password || !profile.onboarding_completed
            ? postAuthPath(profile)
            : safeRedirectPath(redirectTo, postAuthPath(profile));

        toast.success("Sesión iniciada");
        router.replace(destination);
        router.refresh();
      } catch {
        setError(AUTH_ERRORS.generic);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {motivo === "inactiva" && (
        <p className="rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning-foreground">
          Tu cuenta está desactivada. Contactá a un administrador.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <div className="space-y-2">
        <Label htmlFor="username">Usuario</Label>
        <Input
          id="username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          placeholder="tu.usuario"
          disabled={pending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Contraseña</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="••••••••••••"
            className="pr-11"
            disabled={pending}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Ingresando…
          </>
        ) : (
          "Ingresar"
        )}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        ¿Olvidaste tu contraseña? Contactá a un administrador para que te
        genere una temporal.
      </p>
    </form>
  );
}
