"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { useVisualViewport } from "@/hooks/use-visual-viewport";
import { cn } from "@/lib/utils";

type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Si es false, tocar fuera no cierra la hoja (útil con formularios). */
  dismissible?: boolean;
  className?: string;
};

/**
 * Hoja inferior en móvil y modal centrado en pantallas grandes.
 * Sube por encima del teclado virtual para que el foco nunca quede tapado.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  dismissible = true,
  className,
}: SheetProps) {
  const viewport = useVisualViewport();

  const style = {
    "--sheet-bottom": `${viewport.bottomInset}px`,
    "--sheet-max":
      viewport.height !== null
        ? `${Math.round(viewport.height * 0.92)}px`
        : "92dvh",
  } as React.CSSProperties;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          style={style}
          onInteractOutside={(event) => {
            if (!dismissible) event.preventDefault();
          }}
          className={cn(
            "sheet-content fixed inset-x-0 bottom-[var(--sheet-bottom)] z-50 flex max-h-[var(--sheet-max)] flex-col overflow-hidden rounded-t-3xl border-t border-border bg-background shadow-2xl outline-none",
            "md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:max-h-[85dvh] md:w-[28rem] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:border",
            className,
          )}
        >
          <div
            aria-hidden
            className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-muted-foreground/25 md:hidden"
          />
          <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-2 pt-3">
            <div className="min-w-0">
              <DialogPrimitive.Title className="text-lg font-semibold leading-tight">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-0.5 text-sm text-muted-foreground">
                  {description}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">
                  {title}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Cerrar"
              className="-mr-2 flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent active:scale-95"
            >
              <X className="size-5" />
            </DialogPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
            {children}
          </div>
          {footer ? (
            <div className="shrink-0 border-t border-border bg-background px-5 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-3">
              {footer}
            </div>
          ) : (
            <div className="h-[env(safe-area-inset-bottom,0px)] shrink-0" />
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
