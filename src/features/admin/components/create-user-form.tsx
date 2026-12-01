"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createUserAction } from "@/features/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function CreateUserForm() {
  const [role, setRole] = useState<"USER" | "ADMIN">("USER");
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Crear usuario</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-3 md:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            setTempPassword(null);
            startTransition(async () => {
              const result = await createUserAction({
                fullName: String(form.get("fullName") ?? ""),
                username: String(form.get("username") ?? ""),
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
            });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Nombre y apellido</Label>
            <Input id="fullName" name="fullName" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="username">Nombre de usuario</Label>
            <Input id="username" name="username" required minLength={3} />
          </div>
          <div className="space-y-1.5">
            <Label>Rol</Label>
            <Select
              value={role}
              onValueChange={(v) => setRole(v as "USER" | "ADMIN")}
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
              Crear cuenta
            </Button>
          </div>
        </form>
        {tempPassword && (
          <div className="mt-4 rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm">
            <p className="font-medium">Contraseña temporal (se muestra una sola vez)</p>
            <p className="mt-1 break-all font-mono">{tempPassword}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
