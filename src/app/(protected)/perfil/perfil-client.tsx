"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Download, Loader2, LogOut, Shield } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/currency-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { changePasswordAction, logoutAction } from "@/features/auth/actions";
import { createHourlyRateAction } from "@/features/rates/actions";
import { updateThemePreferenceAction } from "@/features/profile/actions";
import type { HourlyRate, ThemePreference, UserRole } from "@/lib/supabase/types";
import { formatCurrencyARS, parsePesosInput } from "@/lib/money";
import { formatDateDisplay, getTodayLocalDate } from "@/lib/dates";
import { PASSWORD_MIN } from "@/config/app";

export function PerfilClient({
  profile,
  currentRate,
  rates,
}: {
  profile: {
    fullName: string;
    username: string;
    role: UserRole;
    themePreference: ThemePreference;
  };
  currentRate: HourlyRate | null;
  rates: HourlyRate[];
}) {
  const { theme, setTheme } = useTheme();
  const [rateDisplay, setRateDisplay] = useState("");
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
  const [pending, startTransition] = useTransition();
  const [canInstall, setCanInstall] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<{
    prompt: () => Promise<void>;
  } | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as unknown as { prompt: () => Promise<void> });
      setCanInstall(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  function onThemeChange(value: string) {
    setTheme(value);
    startTransition(async () => {
      const result = await updateThemePreferenceAction(
        value as ThemePreference,
      );
      if (!result.ok) toast.error(result.error);
    });
  }

  function onPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await changePasswordAction({
        currentPassword: String(fd.get("currentPassword") ?? ""),
        newPassword: String(fd.get("newPassword") ?? ""),
        confirmPassword: String(fd.get("confirmPassword") ?? ""),
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Contraseña actualizada");
      e.currentTarget.reset();
    });
  }

  function onRate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const amountPesos = parsePesosInput(rateDisplay);
    const effectiveFrom = String(fd.get("effectiveFrom") ?? getTodayLocalDate());
    if (amountPesos == null || amountPesos <= 0) {
      toast.error("Ingresá un importe válido");
      return;
    }
    startTransition(async () => {
      const result = await createHourlyRateAction({
        amountPesos,
        effectiveFrom,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Nueva tarifa guardada");
      setRateDisplay("");
      e.currentTarget.reset();
    });
  }

  async function installPwa() {
    if (!deferredPrompt) {
      toast.message(
        "En iPhone: Compartir → Agregar a pantalla de inicio. En Android: menú del navegador → Instalar app.",
      );
      return;
    }
    await deferredPrompt.prompt();
    setCanInstall(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Perfil</h1>
        <p className="text-sm text-muted-foreground">
          Datos de cuenta, apariencia y seguridad.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{profile.fullName}</CardTitle>
          <CardDescription>
            @{profile.username}
            {profile.role === "ADMIN" ? " · Administrador" : ""}
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Apariencia</CardTitle>
          <CardDescription>Tema de la aplicación</CardDescription>
        </CardHeader>
        <CardContent>
          {mounted ? (
            <Select value={theme ?? profile.themePreference} onValueChange={onThemeChange}>
              <SelectTrigger className="max-w-xs">
                <SelectValue placeholder="Tema" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="system">Sistema</SelectItem>
                <SelectItem value="light">Claro</SelectItem>
                <SelectItem value="dark">Oscuro</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <div className="h-11 max-w-xs animate-pulse rounded-lg bg-muted" />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tarifa horaria</CardTitle>
          <CardDescription>
            Vigente:{" "}
            {currentRate
              ? `${formatCurrencyARS(currentRate.amount_cents)}/h desde ${formatDateDisplay(currentRate.effective_from)}`
              : "sin tarifa"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={onRate} className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="amountPesos">Nueva tarifa (ARS/h)</Label>
              <CurrencyInput
                id="amountPesos"
                value={rateDisplay}
                onValueChange={(display) => setRateDisplay(display)}
                required
                disabled={pending}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="effectiveFrom">Vigente desde</Label>
              <Input
                id="effectiveFrom"
                name="effectiveFrom"
                type="date"
                defaultValue={getTodayLocalDate()}
                required
                disabled={pending}
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={pending} className="w-full">
                Agregar tarifa
              </Button>
            </div>
          </form>
          {rates.length > 0 && (
            <ul className="space-y-1 text-sm text-muted-foreground">
              {rates.slice(0, 5).map((rate) => (
                <li key={rate.id}>
                  {formatCurrencyARS(rate.amount_cents)}/h · desde{" "}
                  {formatDateDisplay(rate.effective_from)}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cambiar contraseña</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onPassword} className="grid max-w-md gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="currentPassword">Contraseña actual</Label>
              <Input
                id="currentPassword"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                disabled={pending}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="newPassword">Nueva contraseña</Label>
              <Input
                id="newPassword"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={PASSWORD_MIN}
                required
                disabled={pending}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Confirmar</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={PASSWORD_MIN}
                required
                disabled={pending}
              />
            </div>
            <Button type="submit" disabled={pending}>
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Guardando…
                </>
              ) : (
                "Actualizar contraseña"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Instalar app</CardTitle>
          <CardDescription>
            Podés usar Horas+ como aplicación en el celular.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={installPwa}>
            <Download className="size-4" />
            {canInstall ? "Instalar Horas+" : "Cómo instalar"}
          </Button>
        </CardContent>
      </Card>

      {profile.role === "ADMIN" && (
        <Button asChild variant="secondary">
          <Link href="/administracion">
            <Shield className="size-4" />
            Ir a Administración
          </Link>
        </Button>
      )}

      <Separator />

      <form action={logoutAction}>
        <Button type="submit" variant="destructive">
          <LogOut className="size-4" />
          Cerrar sesión
        </Button>
      </form>
    </div>
  );
}
