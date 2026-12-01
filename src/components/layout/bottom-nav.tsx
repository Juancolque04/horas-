"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLinkStatus } from "next/link";
import {
  BarChart3,
  CirclePlus,
  Clock3,
  Home,
  Loader2,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Home;
  primary?: boolean;
};

const items: NavItem[] = [
  { href: "/inicio", label: "Inicio", icon: Home },
  { href: "/horas", label: "Horas", icon: Clock3 },
  { href: "/horas?nuevo=1", label: "Registrar", icon: CirclePlus, primary: true },
  { href: "/estadisticas", label: "Stats", icon: BarChart3 },
  { href: "/perfil", label: "Perfil", icon: UserRound },
];

function BottomNavLinkContent({
  item,
  active,
}: {
  item: NavItem;
  active: boolean;
}) {
  const { pending } = useLinkStatus();
  const Icon = item.icon;

  return (
    <span
      className={cn(
        "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium",
        active ? "text-primary" : "text-muted-foreground",
        pending && "text-primary",
        item.primary && "-mt-3",
      )}
    >
      <span
        className={cn(
          "flex items-center justify-center",
          item.primary &&
            "size-12 rounded-2xl bg-primary text-primary-foreground shadow-sm",
        )}
      >
        {pending ? (
          <Loader2
            className={cn(
              "animate-spin",
              item.primary ? "size-6 text-primary-foreground" : "size-5 text-primary",
            )}
            aria-hidden
          />
        ) : (
          <Icon className={cn(item.primary ? "size-6" : "size-5")} />
        )}
      </span>
      <span className={cn(item.primary && "text-primary")}>{item.label}</span>
    </span>
  );
}

export function BottomNav({ onRegister }: { onRegister?: () => void }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-safe backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5 px-1 pt-1">
        {items.map((item) => {
          const hrefPath = item.href.split("?")[0]!;
          const active =
            !item.primary &&
            (pathname === hrefPath || pathname.startsWith(`${hrefPath}/`));
          const Icon = item.icon;

          if (item.primary && onRegister) {
            return (
              <li key={item.href}>
                <button
                  type="button"
                  onClick={onRegister}
                  className="-mt-3 flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium text-primary"
                >
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                    <Icon className="size-6" />
                  </span>
                  <span>{item.label}</span>
                </button>
              </li>
            );
          }

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className="block hover:text-foreground"
                aria-current={active ? "page" : undefined}
              >
                <BottomNavLinkContent item={item} active={active} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
