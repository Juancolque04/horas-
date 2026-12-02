"use client";

import { useSyncExternalStore } from "react";

export type VisualViewportState = {
  /** Alto visible real (se achica cuando aparece el teclado). */
  height: number | null;
  /** Desplazamiento superior del viewport visual (iOS al abrir el teclado). */
  top: number;
  keyboardOpen: boolean;
  /** Espacio ocupado debajo del viewport visual (teclado virtual). */
  bottomInset: number;
};

const SERVER_SNAPSHOT = "";

function subscribe(callback: () => void) {
  const vv = window.visualViewport;
  if (!vv) return () => undefined;
  vv.addEventListener("resize", callback);
  vv.addEventListener("scroll", callback);
  return () => {
    vv.removeEventListener("resize", callback);
    vv.removeEventListener("scroll", callback);
  };
}

function getSnapshot() {
  const vv = window.visualViewport;
  if (!vv) return SERVER_SNAPSHOT;
  return `${Math.round(vv.height)}|${Math.round(vv.offsetTop)}|${window.innerHeight}`;
}

/**
 * Sigue el viewport visual para que capas `fixed` (como el asistente de
 * registro) no queden tapadas por el teclado virtual en iOS/Android.
 */
export function useVisualViewport(): VisualViewportState {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => SERVER_SNAPSHOT,
  );

  if (!snapshot) {
    return { height: null, top: 0, keyboardOpen: false, bottomInset: 0 };
  }

  const [height, top, inner] = snapshot.split("|").map(Number) as [
    number,
    number,
    number,
  ];
  return {
    height,
    top,
    keyboardOpen: inner - height > 120,
    bottomInset: Math.max(0, inner - height - top),
  };
}
