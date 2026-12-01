"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, KeyRound, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  createUser,
  resetPassword,
  setActive,
  setRole,
  type AdminDashboardStats,
} from "@/features/admin/actions";
import type { UserRole } from "@/lib/supabase/types";
import { formatDateDisplay } from "@/lib/dates";

type AdminUser = {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  must_change_password: boolean;
  onboarding_completed: boolean;
};

export function AdminClient({
  users,
  stats,
}: {
  users: AdminUser[];
  stats: AdminDashboardStats;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [role, setRoleValue] = useState<UserRole>("USER");

  function onCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await createUser({
        fullName: String(fd.get("fullName") ?? ""),
        username: String(fd.get("username") ?? ""),
        role,
        isActive: true,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setTempPassword(result.data.temporaryPassword);
      toast.success(`Usuario @${result.data.username} creado`);
      e.currentTarget.reset();
      setRoleValue("USER");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Administración</h1>
        <p className="text-sm text-muted-foreground">
          Gestión de cuentas. No hay acceso a datos laborales de otros usuarios.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Usuarios" value={stats.total} />
        <Stat label="Activos" value={stats.active} />
        <Stat label="Admins" value={stats.admins} />
        <Stat label="Inactivos" value={stats.inactive} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="size-4" />
            Crear usuario
          </CardTitle>
          <CardDescription>
            Se genera una contraseña temporal que deberá cambiar al ingresar.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={onCreate} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Nombre completo</Label>
              <Input id="fullName" name="fullName" required disabled={pending} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="username">Usuario</Label>
              <Input
                id="username"
                name="username"
                required
                autoCapitalize="none"
                disabled={pending}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Rol</Label>
              <Select
                value={role}
                onValueChange={(v) => setRoleValue(v as UserRole)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USER">Usuario</SelectItem>
                  <SelectItem value="ADMIN">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={pending} className="w-full">
                {pending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Creando…
                  </>
                ) : (
                  "Crear cuenta"
                )}
              </Button>
            </div>
          </form>
          {tempPassword && (
            <p className="rounded-xl bg-muted px-3 py-2 text-sm">
              Contraseña temporal:{" "}
              <code className="font-mono font-semibold">{tempPassword}</code>
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cuentas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {users.map((user) => (
            <div
              key={user.id}
              className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium">{user.full_name}</p>
                <p className="text-sm text-muted-foreground">
                  @{user.username} · desde{" "}
                  {formatDateDisplay(user.created_at.slice(0, 10))}
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <Badge variant={user.is_active ? "success" : "secondary"}>
                    {user.is_active ? "Activo" : "Inactivo"}
                  </Badge>
                  <Badge variant={user.role === "ADMIN" ? "default" : "outline"}>
                    {user.role === "ADMIN" ? "Admin" : "Usuario"}
                  </Badge>
                  {user.must_change_password && (
                    <Badge variant="warning">Debe cambiar clave</Badge>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() => {
                    startTransition(async () => {
                      const result = await setActive(user.id, !user.is_active);
                      if (!result.ok) toast.error(result.error);
                      else {
                        toast.success(
                          user.is_active
                            ? "Usuario desactivado"
                            : "Usuario activado",
                        );
                        router.refresh();
                      }
                    });
                  }}
                >
                  {user.is_active ? "Desactivar" : "Activar"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() => {
                    const next: UserRole =
                      user.role === "ADMIN" ? "USER" : "ADMIN";
                    startTransition(async () => {
                      const result = await setRole(user.id, next);
                      if (!result.ok) toast.error(result.error);
                      else {
                        toast.success("Rol actualizado");
                        router.refresh();
                      }
                    });
                  }}
                >
                  {user.role === "ADMIN" ? "Quitar admin" : "Hacer admin"}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pending}
                  onClick={() => {
                    startTransition(async () => {
                      const result = await resetPassword(user.id);
                      if (!result.ok) {
                        toast.error(result.error);
                        return;
                      }
                      setTempPassword(result.data.temporaryPassword);
                      toast.success("Contraseña restablecida");
                    });
                  }}
                >
                  <KeyRound className="size-4" />
                  Reset clave
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
        <CardTitle>{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}
