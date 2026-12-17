"use client";

import { AlertTriangle, CheckCircle2, Clock3, Flame } from "lucide-react";
import type { DietRow, KitchenSummary } from "@/lib/kitchen";
import { cn } from "@/lib/utils";

function itemLine(row: DietRow): string {
  return `${row.diet.time} · Room ${row.room?.number ?? "—"} · ${
    row.patient?.name ?? "Unknown"
  } — 1× ${row.diet.label}`;
}

const TONES = {
  overdue: {
    wrap: "border-clay-400/50 bg-clay-100/80 text-clay-600",
    title: "text-clay-600",
    icon: AlertTriangle,
  },
  due: {
    wrap: "border-amber-300 bg-amber-50 text-amber-800",
    title: "text-amber-800",
    icon: Flame,
  },
  next: {
    wrap: "border-moss-200 bg-moss-50 text-moss-700",
    title: "text-moss-700",
    icon: Clock3,
  },
  clear: {
    wrap: "border-moss-200 bg-moss-50 text-moss-700",
    title: "text-moss-700",
    icon: CheckCircle2,
  },
} as const;

export function DeliveryBanner({ summary }: { summary: KitchenSummary }) {
  const tone =
    summary.overdue.length > 0
      ? "overdue"
      : summary.dueSoon.length > 0
        ? "due"
        : summary.next
          ? "next"
          : "clear";
  const style = TONES[tone];
  const Icon = style.icon;

  const headline =
    tone === "overdue"
      ? `Overdue — ${summary.overdue.length} diet item${summary.overdue.length === 1 ? "" : "s"} past its slot`
      : tone === "due"
        ? `Due now — ${summary.dueSoon.length} item${summary.dueSoon.length === 1 ? "" : "s"} ready to serve`
        : tone === "next"
          ? `Next up — ${summary.next?.diet.time} · Room ${summary.next?.room?.number ?? "—"}`
          : "All diet deliveries are complete for this view";

  const lines =
    tone === "overdue"
      ? summary.overdue.slice(0, 3).map(itemLine)
      : tone === "due"
        ? summary.dueSoon.slice(0, 3).map(itemLine)
        : tone === "next" && summary.next
          ? [`${summary.next.patient?.name ?? "Unknown"} — 1× ${summary.next.diet.label}`]
          : [];

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("rounded-2xl border px-4 py-3 shadow-panel", style.wrap)}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Icon className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className={cn("text-sm font-semibold", style.title)}>{headline}</p>
            {lines.length > 0 ? (
              <ul className="mt-1 space-y-0.5 text-[11px] opacity-90">
                {lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-0.5 text-[11px] opacity-80">
                Kitchen and admin see this banner update the moment a tray is marked.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-medium">
          <span className="rounded-full bg-white/70 px-2 py-0.5 ring-1 ring-current/20">
            {summary.pending} pending
          </span>
          <span className="rounded-full bg-white/70 px-2 py-0.5 ring-1 ring-current/20">
            {summary.delivered} delivered
          </span>
          <span className="rounded-full bg-white/70 px-2 py-0.5 ring-1 ring-current/20">
            {summary.late} late
          </span>
          <span className="rounded-full bg-white/70 px-2 py-0.5 ring-1 ring-current/20">
            {summary.cancelled} cancelled
          </span>
        </div>
      </div>
    </div>
  );
}
