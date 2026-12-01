import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: defaultCache,
  fallbacks: {
    entries: [
      {
        url: "/~offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

/**
 * Arranque de la PWA: responde al instante con la pantalla de carga precacheada
 * (sin esperar a la red) y esa página navega a /inicio. Solo intercepta el
 * start_url del manifest (/inicio?source=pwa); el destino final es limpio, así
 * que no hay bucle. Debe registrarse ANTES de serwist.addEventListeners().
 */
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.mode !== "navigate") return;

  const url = new URL(request.url);
  if (
    url.origin !== self.location.origin ||
    url.pathname !== "/inicio" ||
    url.searchParams.get("source") !== "pwa"
  ) {
    return;
  }

  event.stopImmediatePropagation();
  event.respondWith(
    (async () => {
      const launch = await serwist.matchPrecache("/launch.html");
      return launch ?? fetch(request);
    })(),
  );
});

serwist.addEventListeners();
