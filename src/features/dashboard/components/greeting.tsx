"use client";

import { useSyncExternalStore } from "react";
import {
  formatLongDateDisplay,
  getLocalHour,
  greetingForHour,
} from "@/lib/dates";

function subscribe() {
  return () => undefined;
}

export function Greeting({ fullName }: { fullName: string }) {
  const greeting = useSyncExternalStore(
    subscribe,
    () => greetingForHour(getLocalHour()),
    () => "Hola",
  );
  const dateLabel = useSyncExternalStore(
    subscribe,
    () => formatLongDateDisplay(new Date()),
    () => "",
  );
  const firstName = fullName.trim().split(/\s+/)[0] || fullName;

  return (
    <div>
      <p className="text-sm capitalize text-muted-foreground">
        {dateLabel || "…"}
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
        {greeting}, {firstName}
      </h1>
    </div>
  );
}
