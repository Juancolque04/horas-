"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLinkStatus } from "next/link";
import {
  BarChart3,
  Clock3,
  Home,
  Loader2,
  Plus,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Home;
};

const leftItems: NavItem[] = [
  { href: "/inicio", label: "Inicio", icon: Home },
  { href: "/horas", label: "Horas", icon: Clock3 },
];

const rightItems: NavItem[] = [
  { href: "/estadisticas", label: "Stats", icon: BarChart3 },
  { href: "/perfil", label: "Perfil", icon: UserRound },
];

function NavLinkContent({ item, active }: { item: NavItem; active: boolean }) {
  const { pending } = useLinkStatus();
  const Icon = item.icon;
  const highlighted = active || pending;

  return (
    <span className="flex h-full flex-col items-center justify-center gap-1">
      <span
        className={cn(
          "flex h-8 w-14 items-center justify-center rounded-full transition-colors",
          highlighted ? "bg-primary/12 text-primary" : "text-muted-foreground",
        )}
      >
        {pending ? (
          <Loader2 className="size-[22px] animate-spin" aria-hidden />
        ) : (
          <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 2} />
        )}
      </span>
      <span
        className={cn(
          "text-xs leading-none",
          highlighted
            ? "font-semibold text-primary"
            : "font-medium text-muted-foreground",
        )}
      >
        {item.label}
      </span>
    </span>
  );
}

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active =
    pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <li className="h-full">
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className="block h-full rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95 active:bg-muted/60"
      >
        <NavLinkContent item={item} active={active} />
      </Link>
    </li>
  );
}

export function BottomNav({ onRegister }: { onRegister?: () => void }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="floating-nav fixed inset-x-3 z-40 md:hidden"
    >
      <ul className="relative grid h-[4.5rem] grid-cols-[1fr_1fr_4.5rem_1fr_1fr] items-stretch rounded-[1.75rem] border border-border bg-card/95 px-1.5 shadow-[0_8px_30px_rgb(0_0_0/0.12)] backdrop-blur-md">
        {leftItems.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}

        <li className="relative h-full">
          <button
            type="button"
            onClick={onRegister}
            aria-label="Registrar horas extras"
            className="group absolute inset-x-0 bottom-0 top-0 flex flex-col items-center justify-end pb-2.5 outline-none"
          >
            <span className="absolute -top-6 flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_6px_18px_rgb(0_0_0/0.25)] ring-[5px] ring-background transition-transform group-focus-visible:ring-ring group-active:scale-90">
              <Plus className="size-8" strokeWidth={2.4} />
            </span>
            <span className="text-xs font-semibold leading-none text-primary">
              Registrar
            </span>
          </button>
        </li>

        {rightItems.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
      </ul>
    </nav>
  );
}
