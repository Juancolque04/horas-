import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Sin conexión",
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div className="flex size-14 items-center justify-center rounded-2xl bg-warning/15 text-warning">
        <WifiOff className="size-7" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Sin conexión</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Horas+ necesita internet para consultar y guardar tu información.
          Reintentá cuando vuelva la conexión.
        </p>
      </div>
      <Button asChild>
        <Link href="/inicio">Reintentar</Link>
      </Button>
    </main>
  );
}
