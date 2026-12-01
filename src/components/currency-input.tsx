"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { maskPesosInput } from "@/lib/money";
import { cn } from "@/lib/utils";

type CurrencyInputProps = Omit<
  React.ComponentProps<"input">,
  "type" | "value" | "onChange" | "inputMode" | "defaultValue"
> & {
  value: string;
  onValueChange: (display: string, pesos: number | null) => void;
  /** Nombre del hidden con el valor numérico en pesos (para FormData). */
  name?: string;
};

export function CurrencyInput({
  value,
  onValueChange,
  name,
  className,
  ...props
}: CurrencyInputProps) {
  const pesos = maskPesosInput(value).pesos;

  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">
        $
      </span>
      <Input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => {
          const next = maskPesosInput(e.target.value);
          onValueChange(next.display, next.pesos);
        }}
        className={cn("pl-7 tabular-nums", className)}
        {...props}
      />
      {name ? (
        <input
          type="hidden"
          name={name}
          value={pesos == null ? "" : String(pesos)}
        />
      ) : null}
    </div>
  );
}
