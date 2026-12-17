"use client";

import { Sparkles, UtensilsCrossed } from "lucide-react";
import { dayOfStay } from "@/lib/clinical";
import { occupantsOf, roomDisplayStatus, type RoomDisplayStatus } from "@/lib/occupancy";
import { slotStartLabel } from "@/lib/slots";
import type { Booking, DemoData, DietItem, Room } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<
  RoomDisplayStatus,
  { card: string; chip: string; label: string; footer: string }
> = {
  vacant: {
    card: "border-moss-200 bg-moss-50/50 hover:border-moss-400 hover:bg-moss-50",
    chip: "bg-moss-100 text-moss-700 ring-moss-200",
    label: "Vacant",
    footer: "text-moss-700",
  },
  occupied: {
    card: "border-clay-400/40 bg-clay-100/40 hover:border-clay-400 hover:bg-clay-100/60",
    chip: "bg-clay-100 text-clay-600 ring-clay-400/50",
    label: "Occupied",
    footer: "text-ink-soft/70",
  },
  discharge_pending: {
    card: "border-amber-300 bg-amber-50 hover:border-amber-400 hover:bg-amber-100/70",
    chip: "bg-amber-100 text-amber-700 ring-amber-300",
    label: "Discharge pending",
    footer: "text-amber-700",
  },
};

export function RoomCard({
  room,
  data,
  today,
  onOpen,
}: {
  room: Room;
  data: DemoData;
  today: string;
  onOpen: (roomId: string) => void;
}) {
  const occupants = occupantsOf(room, data.patients);
  const status = roomDisplayStatus(room, data.patients);
  const style = STATUS_STYLE[status];
  const patientIds = new Set(occupants.map((patient) => patient.id));

  const diets = data.diets
    .filter((diet: DietItem) => patientIds.has(diet.patientId) && diet.status === "active")
    .sort((a, b) => a.time.localeCompare(b.time));
  const bookings = data.bookings
    .filter((booking: Booking) => patientIds.has(booking.patientId) && booking.status !== "cancelled")
    .sort((a, b) => a.slotId.localeCompare(b.slotId));

  return (
    <button
      type="button"
      onClick={() => onOpen(room.id)}
      className={cn(
        "flex h-full w-full flex-col gap-2 rounded-xl border p-3.5 text-left transition",
        style.card,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-display text-lg font-semibold leading-none text-ink">{room.number}</p>
          <p className="mt-1 text-[11px] text-ink-soft/75">{room.name}</p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1",
            style.chip,
          )}
        >
          {style.label}
        </span>
      </div>

      <p className="text-[10px] uppercase tracking-[0.12em] text-ink-soft/55">
        {occupants.length}/{room.capacity} beds · ₹{room.tariff.toLocaleString("en-IN")}/day
      </p>

      {occupants.length === 0 ? (
        <p className={cn("mt-auto text-[11px] font-medium", style.footer)}>
          Ready to assign a patient →
        </p>
      ) : (
        <div className="mt-auto space-y-2 border-t border-dashed border-ink/10 pt-2">
          {occupants.slice(0, 2).map((patient) => {
            const stay = dayOfStay(patient, today);
            return (
              <div key={patient.id}>
                <p className="text-xs font-medium text-ink">
                  {patient.name}
                  {patient.dischargePending ? (
                    <span className="ml-1 text-[10px] font-normal text-amber-700">· checkout</span>
                  ) : null}
                </p>
                <p className="text-[10px] text-ink-soft/70">
                  {patient.primaryConcern} · Day {stay.day}
                  {stay.total ? ` of ${stay.total}` : ""}
                </p>
              </div>
            );
          })}
          {occupants.length > 2 ? (
            <p className="text-[10px] text-ink-soft/60">+{occupants.length - 2} more</p>
          ) : null}

          {diets.length > 0 ? (
            <p className="flex items-start gap-1 text-[10px] leading-snug text-ink-soft/70">
              <UtensilsCrossed className="mt-0.5 size-2.5 shrink-0" />
              <span className="line-clamp-1">
                {diets.map((diet) => diet.label).join(" · ")}
              </span>
            </p>
          ) : null}
          {bookings.length > 0 ? (
            <p className="flex items-start gap-1 text-[10px] leading-snug text-ink-soft/70">
              <Sparkles className="mt-0.5 size-2.5 shrink-0" />
              <span className="line-clamp-1">
                {bookings
                  .map((booking) => {
                    const therapy = data.therapies.find((item) => item.id === booking.therapyId);
                    return `${therapy?.name ?? "Therapy"} ${booking.time ?? slotStartLabel(booking.slotId)}`;
                  })
                  .join(" · ")}
              </span>
            </p>
          ) : null}
        </div>
      )}
    </button>
  );
}
