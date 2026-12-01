"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
};

function subscribe() {
  return () => undefined;
}

function getIsInstalled() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean(
      (window.navigator as Navigator & { standalone?: boolean }).standalone,
    )
  );
}

function getIsIOS() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

export function InstallHint() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const installed = useSyncExternalStore(subscribe, getIsInstalled, () => false);
  const isIOS = useSyncExternalStore(subscribe, getIsIOS, () => false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (installed) {
    return (
      <Card>
        <CardContent className="py-4 text-sm text-muted-foreground">
          Horas+ ya está instalada en este dispositivo.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Instalar aplicación</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-muted-foreground">
        {deferred ? (
          <Button
            type="button"
            onClick={async () => {
              await deferred.prompt();
              setDeferred(null);
            }}
          >
            Instalar Horas+
          </Button>
        ) : isIOS ? (
          <p>
            En iPhone o iPad: abrí Horas+ en Safari, tocá Compartir y elegí
            “Agregar a pantalla de inicio”.
          </p>
        ) : (
          <p>
            Cuando tu navegador lo permita, vas a poder instalar Horas+ como
            aplicación.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
