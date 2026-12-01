import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Página no encontrada</h1>
      <p className="text-muted-foreground">
        El recurso que buscás no existe o no tenés acceso.
      </p>
      <Button asChild>
        <Link href="/inicio">Ir al inicio</Link>
      </Button>
    </div>
  );
}
