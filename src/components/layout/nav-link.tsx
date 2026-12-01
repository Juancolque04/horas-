"use client";

/**
 * Helpers de navegación con feedback pendiente.
 * El pending real vive dentro de cada Link vía useLinkStatus
 * (ver bottom-nav.tsx y sidebar.tsx).
 */

export { useLinkStatus as useNavPending } from "next/link";
