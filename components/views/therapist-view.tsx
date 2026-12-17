"use client";

import { useMemo } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Moon,
  Sparkles,
  Sun,
  Timer,
  Undo2,
} from "lucide-react";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, EmptyState, Stat } from "@/components/ui/kit";
import { buildLookups } from "@/lib/lookups";
import { slotLabel, TIME_SLOTS, windowForHour } from "@/lib/slots";
import type { Booking, MealWindow } from "@/lib/types";
import { cn, inr } from "@/lib/utils";
import { BookingStatusBadge } from "./shared";

const WINDOWS: Array<{
  id: MealWindow;
  label: string;
  range: string;
  icon: typeof Sun;
}> = [
  { id: "morning", label: "Morning", range: "08:00 – 12:00", icon: Sun },
  { id: "afternoon", label: "Afternoon", range: "12:00 – 16:00", icon: Coffee },
  { id: "evening", label: "Evening", range: "16:00 – 19:00", icon: Moon },
];

function startHourOf(booking: Booking): number {
  return TIME_SLOTS.find((slot) => slot.id === booking.slotId)?.startHour ?? 0;
}

function completedStamp(iso?: string): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function TherapistView() {
  const { data, activeSlotId, completeBooking, reopenBooking } = useDemoData();
  const lookups = useMemo(() => buildLookups(data), [data]);

  const rows = useMemo(
    () =>
      [...data.bookings]
        .filter((booking) => lookups.patientById.has(booking.patientId))
        .sort((a, b) => startHourOf(a) - startHourOf(b)),
    [data.bookings, lookups.patientById],
  );

  const scheduled = rows.filter((booking) => booking.status === "scheduled").length;
  const completed = rows.filter((booking) => booking.status === "completed").length;
  const cancelled = rows.filter((booking) => booking.status === "cancelled").length;
  const inSlot = rows.filter(
    (booking) => booking.slotId === activeSlotId && booking.status !== "cancelled",
  ).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Sessions today"
          value={String(rows.length - cancelled)}
          hint={`${inSlot} in ${slotLabel(activeSlotId)}`}
          icon={Sparkles}
        />
        <Stat
          label="Awaiting"
          value={String(scheduled)}
          hint="Not yet marked complete"
          icon={Timer}
          tone="clay"
        />
        <Stat
          label="Completed"
          value={String(completed)}
          hint="Signed off by the therapist"
          icon={CheckCircle2}
          tone="ink"
        />
        <Stat
          label="Cancelled"
          value={String(cancelled)}
          hint="Doctor or voice cancellation"
          icon={Clock}
          tone="sand"
        />
      </div>

      <Card>
        <CardHeader
          title="Therapy schedule"
          subtitle="Every session for today, grouped by morning, afternoon and evening"
          icon={Sparkles}
          action={<Badge tone="moss">{slotLabel(activeSlotId)} on floor</Badge>}
        />

        <div className="divide-y divide-sand-200/70">
          {WINDOWS.map((window) => {
            const Icon = window.icon;
            const windowRows = rows.filter(
              (booking) =>
                windowForHour(startHourOf(booking)) === window.id,
            );
            const done = windowRows.filter((booking) => booking.status === "completed").length;

            return (
              <section key={window.id} className="px-4 py-4 sm:px-5">
                <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-moss-700">
                    <Icon className="size-3.5" />
                    {window.label}
                    <span className="font-normal normal-case tracking-normal text-ink-soft/55">
                      {window.range}
                    </span>
                  </p>
                  <p className="text-[10px] text-ink-soft/55">
                    {done}/{windowRows.length} done
                  </p>
                </div>

                {windowRows.length === 0 ? (
                  <EmptyState message={`No ${window.label.toLowerCase()} sessions.`} />
                ) : (
                  <ul className="space-y-2">
                    {windowRows.map((booking) => {
                      const patient = lookups.patientById.get(booking.patientId);
                      const therapy = lookups.therapyById.get(booking.therapyId);
                      const room = lookups.roomById.get(booking.roomId);
                      const cancelledRow = booking.status === "cancelled";
                      const isActiveSlot = booking.slotId === activeSlotId;

                      return (
                        <li
                          key={booking.id}
                          className={cn(
                            "flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3",
                            cancelledRow
                              ? "border-sand-200 bg-sand-50/50"
                              : isActiveSlot
                                ? "border-moss-300 ring-1 ring-moss-200"
                                : "border-sand-200",
                          )}
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <span className="w-12 shrink-0 pt-0.5 text-xs font-semibold tabular-nums text-ink">
                              {slotLabel(booking.slotId).slice(0, 5)}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={cn(
                                  "truncate text-sm font-semibold text-ink",
                                  cancelledRow && "line-through decoration-clay-400",
                                )}
                              >
                                {patient?.name ?? "Unknown patient"}
                              </p>
                              <p className="truncate text-[11px] text-ink-soft/75">
                                <span className={cn(cancelledRow && "line-through")}>
                                  {therapy?.name ?? "Therapy"}
                                </span>{" "}
                                · {therapy?.durationMin} min · Room {room?.number ?? "—"} ·{" "}
                                {booking.therapist}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <BookingStatusBadge status={booking.status} />
                            {booking.status === "completed" ? (
                              <>
                                <span className="text-[10px] tabular-nums text-ink-soft/60">
                                  {completedStamp(booking.completedAt)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => reopenBooking(booking.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-sand-300 bg-white px-2.5 py-1 text-[11px] font-medium text-ink-soft transition hover:bg-sand-50"
                                >
                                  <Undo2 className="size-3" />
                                  Undo
                                </button>
                              </>
                            ) : cancelledRow ? (
                              <span className="text-[10px] uppercase tracking-[0.1em] text-ink-soft/45">
                                Not performed
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => completeBooking(booking.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-moss-800 px-2.5 py-1 text-[11px] font-medium text-moss-50 transition hover:bg-moss-700"
                              >
                                <Check className="size-3" />
                                Mark completed
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </Card>

      <Card>
        <details className="group">
          <summary className="flex cursor-pointer items-center justify-between px-5 py-4 text-sm font-medium text-ink">
            <span className="inline-flex items-center gap-2">
              <Sparkles className="size-4 text-moss-700" />
              Therapy catalogue
            </span>
            <span className="text-[11px] font-normal text-ink-soft/60 group-open:hidden">
              {data.therapies.length} protocols
            </span>
          </summary>
          <div className="grid gap-3 border-t border-sand-200/70 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {data.therapies.map((therapy) => (
              <div key={therapy.id} className="rounded-xl bg-sand-50 px-3 py-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-ink">
                    {therapy.name}{" "}
                    <span className="font-display text-[11px] text-moss-600">
                      {therapy.sanskritName}
                    </span>
                  </p>
                  <span className="shrink-0 text-[11px] font-medium tabular-nums text-ink">
                    {inr(therapy.price)}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-ink-soft/65">
                  {therapy.durationMin} min ·{" "}
                  {data.bookings.filter((booking) => booking.therapyId === therapy.id).length}{" "}
                  bookings today
                </p>
              </div>
            ))}
          </div>
        </details>
      </Card>
    </div>
  );
}
