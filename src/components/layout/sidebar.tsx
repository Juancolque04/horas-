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
  LogOut,
  Shield,
  UserRound,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/features/auth/actions";
import type { UserRole } from "@/lib/supabase/types";

type SidebarProps = {
  fullName: string;
  username: string;
  role: UserRole;
  onRegister?: () => void;
};

const links = [
  { href: "/inicio", label: "Inicio", icon: Home },
  { href: "/horas", label: "Mis horas", icon: Clock3 },
  { href: "/estadisticas", label: "Estadísticas", icon: BarChart3 },
  { href: "/perfil", label: "Perfil", icon: UserRound },
] as const;

function SidebarLinkContent({
  label,
  icon: Icon,
  active,
}: {
  label: string;
  icon: typeof Home;
  active: boolean;
}) {
  const { pending } = useLinkStatus();

  return (
    <span
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
        active || pending
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden />
      ) : (
        <Icon className="size-4" />
      )}
      {label}
    </span>
  );
}

export function Sidebar({
  fullName,
  username,
  role,
  onRegister,
}: SidebarProps) {
  const pathname = usePathname();
  const isAdmin = role === "ADMIN";

  return (
    <aside className="hidden w-64 shrink-0 border-r border-border bg-card md:flex md:flex-col">
      <div className="border-b border-border px-5 py-5">
        <Logo />
        <p className="mt-3 truncate text-sm font-medium text-foreground">
          {fullName}
        </p>
        <p className="truncate text-xs text-muted-foreground">@{username}</p>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Sidebar">
        {links.map((link) => {
          const active =
            pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
            >
              <SidebarLinkContent
                label={link.label}
                icon={link.icon}
                active={active}
              />
            </Link>
          );
        })}

        {onRegister ? (
          <button
            type="button"
            onClick={onRegister}
            className="flex min-h-11 items-center gap-3 rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <CirclePlus className="size-4" />
            Registrar horas
          </button>
        ) : (
          <Link
            href="/horas?nuevo=1"
            className="flex min-h-11 items-center gap-3 rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <CirclePlus className="size-4" />
            Registrar horas
          </Link>
        )}

        {isAdmin && (
          <Link
            href="/administracion"
            aria-current={pathname.startsWith("/administracion") ? "page" : undefined}
          >
            <SidebarLinkContent
              label="Administración"
              icon={Shield}
              active={pathname.startsWith("/administracion")}
            />
          </Link>
        )}
      </nav>
      <div className="border-t border-border p-3">
        <form action={logoutAction}>
          <Button type="submit" variant="ghost" className="w-full justify-start">
            <LogOut className="size-4" />
            Cerrar sesión
          </Button>
        </form>
      </div>
    </aside>
  );
}
