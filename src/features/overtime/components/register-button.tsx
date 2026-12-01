"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CirclePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OvertimeWizard } from "@/features/overtime/components/overtime-wizard";

export function RegisterButton({
  currentRateCents,
  label = "Registrar horas",
  variant = "default" as const,
}: {
  currentRateCents: number | null;
  label?: string;
  variant?: "default" | "outline" | "secondary";
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const openFromQuery = searchParams.get("nuevo") === "1";
  const [manualOpen, setManualOpen] = useState(false);
  const open = manualOpen || openFromQuery;

  return (
    <>
      <Button
        variant={variant}
        onClick={() => setManualOpen(true)}
        className="min-h-11"
      >
        <CirclePlus className="size-4" />
        {label}
      </Button>
      <OvertimeWizard
        key={open ? "open" : "closed"}
        open={open}
        onOpenChange={(next) => {
          setManualOpen(next);
          if (!next && openFromQuery) {
            router.replace("/horas");
          }
        }}
        currentRateCents={currentRateCents}
      />
    </>
  );
}
