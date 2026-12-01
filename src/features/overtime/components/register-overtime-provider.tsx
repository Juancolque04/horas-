"use client";

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { OvertimeWizard } from "@/features/overtime/components/overtime-wizard";

type RegisterOvertimeContextValue = {
  openRegister: () => void;
};

const RegisterOvertimeContext =
  createContext<RegisterOvertimeContextValue | null>(null);

export function useRegisterOvertime() {
  const ctx = useContext(RegisterOvertimeContext);
  if (!ctx) {
    throw new Error(
      "useRegisterOvertime debe usarse dentro de RegisterOvertimeProvider",
    );
  }
  return ctx;
}

/**
 * Única instancia del asistente de registro para toda la app autenticada.
 * Cualquier pantalla lo abre con `useRegisterOvertime().openRegister()`
 * o con el enlace `?nuevo=1`.
 */
export function RegisterOvertimeProvider({
  children,
  currentRateCents,
  draftScope,
}: {
  children: ReactNode;
  currentRateCents: number | null;
  draftScope: string;
}) {
  const [open, setOpen] = useState(false);
  const openRegister = useCallback(() => setOpen(true), []);
  const value = useMemo(() => ({ openRegister }), [openRegister]);

  return (
    <RegisterOvertimeContext.Provider value={value}>
      {children}
      <Suspense fallback={null}>
        <NewQueryOpener onOpen={openRegister} />
      </Suspense>
      <OvertimeWizard
        open={open}
        onOpenChange={setOpen}
        currentRateCents={currentRateCents}
        draftScope={draftScope}
      />
    </RegisterOvertimeContext.Provider>
  );
}

/** Abre el asistente con `?nuevo=1` y limpia el parámetro de la URL. */
function NewQueryOpener({ onOpen }: { onOpen: () => void }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const requested = searchParams.get("nuevo") === "1";

  useEffect(() => {
    if (!requested) return;
    onOpen();
    const next = new URLSearchParams(searchParams.toString());
    next.delete("nuevo");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }, [requested, onOpen, searchParams, pathname, router]);

  return null;
}
