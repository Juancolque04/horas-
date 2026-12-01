"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function buildPageItems(
  current: number,
  total: number,
): Array<number | "ellipsis"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const items: Array<number | "ellipsis"> = [1];
  if (current > 3) items.push("ellipsis");

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p += 1) items.push(p);

  if (current < total - 2) items.push("ellipsis");
  items.push(total);
  return items;
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  className,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  className?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, total);
  const pages = buildPageItems(safePage, totalPages);

  return (
    <nav
      aria-label="Paginación"
      className={cn(
        "flex min-w-0 flex-nowrap items-center justify-end gap-1 overflow-x-auto",
        className,
      )}
    >
      <p className="mr-1 whitespace-nowrap text-[11px] text-muted-foreground tabular-nums sm:text-xs">
        {total === 0 ? (
          "0 resultados"
        ) : (
          <>
            <span className="font-medium text-foreground">
              {from}–{to}
            </span>
            <span className="mx-1 text-border">/</span>
            {total}
          </>
        )}
      </p>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="size-7 shrink-0 p-0"
        disabled={safePage <= 1}
        onClick={() => onPageChange(safePage - 1)}
        aria-label="Página anterior"
      >
        <ChevronLeft className="size-3.5" />
      </Button>

      {pages.map((item, index) =>
        item === "ellipsis" ? (
          <span
            key={`e-${index}`}
            className="px-0.5 text-[11px] text-muted-foreground"
            aria-hidden
          >
            …
          </span>
        ) : (
          <Button
            key={item}
            type="button"
            variant={item === safePage ? "secondary" : "ghost"}
            size="sm"
            className={cn(
              "size-7 shrink-0 p-0 text-[11px] tabular-nums",
              item === safePage && "pointer-events-none font-semibold",
            )}
            onClick={() => onPageChange(item)}
            aria-label={`Ir a la página ${item}`}
            aria-current={item === safePage ? "page" : undefined}
          >
            {item}
          </Button>
        ),
      )}

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="size-7 shrink-0 p-0"
        disabled={safePage >= totalPages}
        onClick={() => onPageChange(safePage + 1)}
        aria-label="Página siguiente"
      >
        <ChevronRight className="size-3.5" />
      </Button>
    </nav>
  );
}
