"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

const pad = (value: number) => String(value).padStart(2, "0");

function formatClock(date: Date) {
  const hours = date.getHours();
  return {
    time: `${pad(hours % 12 || 12)}:${pad(date.getMinutes())}:${pad(date.getSeconds())} ${
      hours >= 12 ? "PM" : "AM"
    }`,
    date: date.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
  };
}

export function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const clock = now ? formatClock(now) : null;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-sand-200 bg-white/80 px-3 py-2">
      <span className="relative grid size-8 place-items-center rounded-lg bg-moss-800 text-moss-100">
        <Clock className="size-4" />
        <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-clay-400 ring-2 ring-white" />
      </span>
      <div className="leading-tight">
        <p className="font-display text-sm font-semibold tabular-nums text-ink">
          {clock?.time ?? "--:--:--"}
        </p>
        <p className="text-[11px] text-ink-soft/75">{clock?.date ?? "syncing clock…"}</p>
      </div>
    </div>
  );
}
