"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  resetPasswordAction,
  setUserActiveAction,
} from "@/features/admin/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateDisplay } from "@/lib/dates";

type UserRow = {
  id: string;
  username: string;
  full_name: string;
  role: "USER" | "ADMIN";
  is_active: boolean;
  created_at: string;
};

export function UsersTable({ users }: { users: UserRow[] }) {
  const [pending, startTransition] = useTransition();
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Cuentas</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {tempPassword && (
          <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm">
            <p className="font-medium">Contraseña temporal generada</p>
            <p className="mt-1 break-all font-mono">{tempPassword}</p>
          </div>
        )}
        {users.map((user) => (
          <div
            key={user.id}
            className="flex flex-col gap-3 rounded-xl border border-border p-3 md:flex-row md:items-center md:justify-between"
          >
            <div>
              <p className="font-medium">{user.full_name}</p>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
              <div className="mt-1 flex flex-wrap gap-2">
                <Badge variant="outline">
                  {user.role === "ADMIN" ? "Admin" : "Usuario"}
                </Badge>
                <Badge variant={user.is_active ? "secondary" : "outline"}>
                  {user.is_active ? "Activa" : "Inactiva"}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Alta {formatDateDisplay(user.created_at.slice(0, 10))}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() => {
                  startTransition(async () => {
                    const result = await setUserActiveAction(
                      user.id,
                      !user.is_active,
                    );
                    if (!result.ok) toast.error(result.error);
                    else toast.success("Estado actualizado");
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
                  if (
                    !window.confirm(
                      `¿Restablecer la contraseña de @${user.username}?`,
                    )
                  ) {
                    return;
                  }
                  startTransition(async () => {
                    const result = await resetPasswordAction(user.id);
                    if (!result.ok) toast.error(result.error);
                    else {
                      setTempPassword(result.data.temporaryPassword);
                      toast.success("Contraseña restablecida");
                    }
                  });
                }}
              >
                Restablecer clave
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
