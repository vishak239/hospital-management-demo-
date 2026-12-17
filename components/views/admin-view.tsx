"use client";

import { useMemo } from "react";
import {
  Building2,
  CalendarClock,
  IndianRupee,
  Leaf,
  Sparkles,
  Users,
} from "lucide-react";
import { DeliveryBanner } from "@/components/kitchen/delivery-banner";
import { useKitchenClock } from "@/components/kitchen/use-kitchen-clock";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, EmptyState, Stat } from "@/components/ui/kit";
import { kitchenRows, kitchenSummary } from "@/lib/kitchen";
import { buildLookups } from "@/lib/lookups";
import { slotLabel } from "@/lib/slots";
import { inr, titleCase } from "@/lib/utils";
import {
  BookingStatusBadge,
  ROOM_KIND_ICON,
  ROOM_KIND_LABEL,
  RoomStatusBadge,
} from "./shared";

export function AdminView() {
  const { data, activeSlotId } = useDemoData();
  const lookups = useMemo(() => buildLookups(data), [data]);
  const now = useKitchenClock();
  const kitchen = useMemo(
    () => kitchenSummary(kitchenRows(data, "all", now), now),
    [data, now],
  );

  const occupiedRooms = data.rooms.filter((room) => room.status === "occupied").length;
  const occupancy = Math.round((occupiedRooms / data.rooms.length) * 100);
  const inpatients = data.patients.filter((patient) => patient.status === "inpatient");
  const liveBookings = data.bookings.filter((booking) => booking.status !== "cancelled");
  const projectedRevenue = liveBookings.reduce(
    (total, booking) => total + (lookups.therapyById.get(booking.therapyId)?.price ?? 0),
    0,
  );
  const slotBookings = data.bookings.filter(
    (booking) => booking.slotId === activeSlotId && booking.status !== "cancelled",
  );

  const floors = [...new Set(data.rooms.map((room) => room.floor))].sort();

  const therapyMix = data.therapies.map((therapy) => ({
    therapy,
    count: liveBookings.filter((booking) => booking.therapyId === therapy.id).length,
  }));
  const maxMix = Math.max(1, ...therapyMix.map((entry) => entry.count));

  const doshaCounts = data.menuItems.reduce<Record<string, number>>((counts, item) => {
    counts[item.dosha] = (counts[item.dosha] ?? 0) + 1;
    return counts;
  }, {});
  const dominantDosha = Object.entries(doshaCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "tridoshic";
  const mealWindows = new Set(data.menuItems.map((item) => item.meal)).size;

  return (
    <div className="space-y-6">
      <DeliveryBanner summary={kitchen} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Bed & room occupancy"
          value={`${occupancy}%`}
          hint={`${occupiedRooms} of ${data.rooms.length} rooms in use`}
          icon={Building2}
        />
        <Stat
          label="Admitted patients"
          value={String(inpatients.length)}
          hint={`${data.patients.length} patients on the register`}
          icon={Users}
          tone="clay"
        />
        <Stat
          label="Therapies booked"
          value={String(liveBookings.length)}
          hint={`${data.therapies.length} therapy types live`}
          icon={CalendarClock}
        />
        <Stat
          label="Projected revenue"
          value={inr(projectedRevenue)}
          hint="From active therapy bookings"
          icon={IndianRupee}
          tone="ink"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <Card>
          <CardHeader
            title="Floor map"
            subtitle="10 rooms across consultation, therapy and ward floors"
            icon={Building2}
            action={<Badge tone="sand">{data.rooms.length} rooms</Badge>}
          />
          <div className="space-y-5 p-5">
            {floors.map((floor) => (
              <div key={floor}>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft/70">
                  Floor {floor}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {data.rooms
                    .filter((room) => room.floor === floor)
                    .map((room) => {
                      const Icon = ROOM_KIND_ICON[room.kind];
                      const occupants = room.patientIds
                        .map((id) => lookups.patientById.get(id)?.name)
                        .filter(Boolean);
                      return (
                        <div
                          key={room.id}
                          className="rounded-xl border border-sand-200 bg-sand-50/50 p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="grid size-7 place-items-center rounded-lg bg-white text-moss-700 ring-1 ring-sand-200">
                                <Icon className="size-3.5" />
                              </span>
                              <div className="leading-tight">
                                <p className="text-sm font-medium text-ink">
                                  Room {room.number} · {room.name}
                                </p>
                                <p className="text-[11px] text-ink-soft/70">
                                  {ROOM_KIND_LABEL[room.kind]} · {room.capacity} bed
                                  {room.capacity > 1 ? "s" : ""}
                                </p>
                              </div>
                            </div>
                            <RoomStatusBadge status={room.status} />
                          </div>
                          <p className="mt-2 truncate text-[11px] text-ink-soft/80">
                            {occupants.length > 0
                              ? occupants.join(", ")
                              : "No patient assigned"}
                          </p>
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Slot board"
              subtitle={`Therapy floor · ${slotLabel(activeSlotId)}`}
              icon={CalendarClock}
            />
            <div className="space-y-2 p-4">
              {slotBookings.length === 0 ? (
                <EmptyState message="No therapies in this slot. Pick another time above." />
              ) : (
                slotBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-sand-200 bg-white px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {lookups.patientById.get(booking.patientId)?.name ?? "Unknown"}
                      </p>
                      <p className="truncate text-[11px] text-ink-soft/75">
                        {lookups.therapyById.get(booking.therapyId)?.name} ·{" "}
                        {lookups.roomById.get(booking.roomId)?.name}
                      </p>
                    </div>
                    <BookingStatusBadge status={booking.status} />
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Therapy mix"
              subtitle="Bookings by therapy type"
              icon={Sparkles}
            />
            <div className="space-y-3 p-5">
              {therapyMix.map(({ therapy, count }) => (
                <div key={therapy.id}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink">{therapy.name}</span>
                    <span className="tabular-nums text-ink-soft/70">{count}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sand-200">
                    <div
                      className="h-full rounded-full bg-moss-500"
                      style={{ width: `${(count / maxMix) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-ink">
              <Leaf className="size-4 text-moss-600" />
              Sattvic diet in service
            </div>
            <p className="mt-1 text-xs text-ink-soft/75">
              {data.menuItems.length} menu items across {mealWindows} meal windows ·{" "}
              {titleCase(dominantDosha)}-dominant menu
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
