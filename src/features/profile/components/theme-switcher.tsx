"use client";

import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex flex-wrap gap-2">
      {[
        { value: "light", label: "Claro" },
        { value: "dark", label: "Oscuro" },
        { value: "system", label: "Automático" },
      ].map((option) => (
        <Button
          key={option.value}
          type="button"
          variant={theme === option.value ? "default" : "outline"}
          onClick={() => setTheme(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}
