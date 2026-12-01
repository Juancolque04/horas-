"use client";

import { useRouter, usePathname } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function HoursFilters({
  preset,
  status,
  order,
  search,
  from,
  to,
}: {
  preset: string;
  status: string;
  order: string;
  search: string;
  from: string;
  to: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  function update(next: Record<string, string>) {
    const params = new URLSearchParams({
      preset,
      status,
      order,
      q: search,
      from,
      to,
      ...next,
    });
    Object.entries(Object.fromEntries(params)).forEach(([k, v]) => {
      if (!v) params.delete(k);
    });
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-3">
      <div className="grid gap-3 md:grid-cols-4">
        <div className="space-y-1.5">
          <Label>Período</Label>
          <Select value={preset} onValueChange={(v) => update({ preset: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="this_month">Este mes</SelectItem>
              <SelectItem value="last_month">Mes anterior</SelectItem>
              <SelectItem value="year">Este año</SelectItem>
              <SelectItem value="all">Todo el historial</SelectItem>
              <SelectItem value="custom">Rango personalizado</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Estado</Label>
          <Select value={status} onValueChange={(v) => update({ status: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="pending">Pendientes</SelectItem>
              <SelectItem value="paid">Cobradas</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Orden</Label>
          <Select value={order} onValueChange={(v) => update({ order: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="desc">Más recientes</SelectItem>
              <SelectItem value="asc">Más antiguas</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="q">Buscar motivo</Label>
          <Input
            id="q"
            defaultValue={search}
            placeholder="Ej.: inventario"
            onBlur={(e) => update({ q: e.target.value })}
          />
        </div>
      </div>
      {preset === "custom" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="from">Desde</Label>
            <Input
              id="from"
              type="date"
              defaultValue={from}
              onChange={(e) => update({ from: e.target.value, preset: "custom" })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="to">Hasta</Label>
            <Input
              id="to"
              type="date"
              defaultValue={to}
              onChange={(e) => update({ to: e.target.value, preset: "custom" })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
