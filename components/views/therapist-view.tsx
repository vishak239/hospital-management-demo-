"use client";

import { useMemo } from "react";
import { CheckCircle2, Clock, Sparkles, Timer } from "lucide-react";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, EmptyState, Stat } from "@/components/ui/kit";
import { buildLookups } from "@/lib/lookups";
import { slotLabel, TIME_SLOTS } from "@/lib/slots";
import { inr } from "@/lib/utils";
import { BookingStatusBadge } from "./shared";

export function TherapistView() {
  const { data, activeSlotId, completeBooking } = useDemoData();
  const lookups = useMemo(() => buildLookups(data), [data]);

  const activeBookings = data.bookings.filter(
    (booking) => booking.slotId === activeSlotId && booking.status !== "cancelled",
  );
  const scheduledCount = data.bookings.filter(
    (booking) => booking.status === "scheduled",
  ).length;
  const completedCount = data.bookings.filter(
    (booking) => booking.status === "completed",
  ).length;

  const slotsWithWork = TIME_SLOTS.filter((slot) =>
    data.bookings.some((booking) => booking.slotId === slot.id && booking.status !== "cancelled"),
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Selected slot"
          value={slotLabel(activeSlotId)}
          hint={`${activeBookings.length} sessions on the floor`}
          icon={Clock}
        />
        <Stat
          label="Scheduled"
          value={String(scheduledCount)}
          hint="Across the whole day"
          icon={Timer}
          tone="clay"
        />
        <Stat
          label="Completed"
          value={String(completedCount)}
          hint="Sessions signed off"
          icon={CheckCircle2}
          tone="ink"
        />
      </div>

      <Card>
        <CardHeader
          title="Sessions in this slot"
          subtitle="Mark a session complete once the patient leaves the room"
          icon={Sparkles}
          action={<Badge tone="sand">{slotLabel(activeSlotId)}</Badge>}
        />
        <div className="space-y-2 p-4">
          {activeBookings.length === 0 ? (
            <EmptyState message="No sessions in this slot — choose another time above." />
          ) : (
            activeBookings.map((booking) => {
              const patient = lookups.patientById.get(booking.patientId);
              const therapy = lookups.therapyById.get(booking.therapyId);
              const room = lookups.roomById.get(booking.roomId);
              return (
                <div
                  key={booking.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand-200 bg-white px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      {patient?.name ?? "Unknown patient"}
                    </p>
                    <p className="text-[11px] text-ink-soft/75">
                      {therapy?.name} · {therapy?.durationMin} min · Room {room?.number ?? "—"} ·{" "}
                      {booking.therapist}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <BookingStatusBadge status={booking.status} />
                    {booking.status === "scheduled" ? (
                      <button
                        type="button"
                        onClick={() => completeBooking(booking.id)}
                        className="rounded-lg border border-moss-200 bg-moss-50 px-2.5 py-1 text-[11px] font-medium text-moss-700 transition hover:bg-moss-100"
                      >
                        Mark complete
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <Card>
          <CardHeader
            title="Day timeline"
            subtitle="Slots that carry at least one therapy"
            icon={Timer}
          />
          <ol className="space-y-3 p-5">
            {slotsWithWork.length === 0 ? (
              <EmptyState message="No therapies booked for today." />
            ) : (
              slotsWithWork.map((slot) => {
                const bookings = data.bookings.filter(
                  (booking) => booking.slotId === slot.id && booking.status !== "cancelled",
                );
                return (
                  <li key={slot.id} className="flex gap-3">
                    <span className="w-24 shrink-0 pt-0.5 text-[11px] font-medium tabular-nums text-moss-700">
                      {slot.label}
                    </span>
                    <div className="flex-1 space-y-1.5 border-l border-sand-300 pl-3">
                      {bookings.map((booking) => (
                        <p key={booking.id} className="text-xs text-ink-soft">
                          <span className="font-medium text-ink">
                            {lookups.therapyById.get(booking.therapyId)?.name}
                          </span>{" "}
                          · {lookups.patientById.get(booking.patientId)?.name}
                        </p>
                      ))}
                    </div>
                  </li>
                );
              })
            )}
          </ol>
        </Card>

        <Card>
          <CardHeader
            title="Therapy catalogue"
            subtitle="Panchakarma & naturopathy protocols"
            icon={Sparkles}
            action={<Badge tone="moss">{data.therapies.length} therapies</Badge>}
          />
          <div className="divide-y divide-sand-200/70">
            {data.therapies.map((therapy) => (
              <div key={therapy.id} className="px-5 py-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm font-medium text-ink">
                    {therapy.name}{" "}
                    <span className="ml-1 font-display text-xs text-moss-600">
                      {therapy.sanskritName}
                    </span>
                  </p>
                  <span className="shrink-0 text-xs font-medium tabular-nums text-ink">
                    {inr(therapy.price)}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-ink-soft/75">
                  {therapy.durationMin} min ·{" "}
                  {data.bookings.filter((booking) => booking.therapyId === therapy.id).length}{" "}
                  bookings today
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-soft/80">
                  {therapy.description}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
