"use client";

import { useMemo, useState } from "react";
import { ClipboardList, Stethoscope, Users } from "lucide-react";
import { CommandBar } from "@/components/command-bar";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, EmptyState, Stat } from "@/components/ui/kit";
import { DOCTORS } from "@/lib/seed";
import { buildLookups } from "@/lib/lookups";
import { slotLabel } from "@/lib/slots";
import { cn, formatDate, initials } from "@/lib/utils";
import { PatientStatusBadge, RoomStatusBadge } from "./shared";

export function DoctorView() {
  const { data, activeSlotId } = useDemoData();
  const lookups = useMemo(() => buildLookups(data), [data]);
  const [doctorId, setDoctorId] = useState<string>("all");

  const visiblePatients =
    doctorId === "all"
      ? data.patients
      : data.patients.filter((patient) => patient.doctorId === doctorId);

  const slotBookings = data.bookings.filter(
    (booking) => booking.slotId === activeSlotId && booking.status !== "cancelled",
  );
  const consultationRooms = data.rooms.filter((room) => room.kind === "consultation");

  return (
    <div className="space-y-6">
      <CommandBar surface="Doctor Command" />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Patients under care"
          value={String(visiblePatients.length)}
          hint={doctorId === "all" ? "Across both doctors" : DOCTORS[doctorId]}
          icon={Users}
        />
        <Stat
          label="Consultation rooms"
          value={`${consultationRooms.filter((room) => room.status === "available").length} free`}
          hint={`${consultationRooms.length} rooms on floor 1`}
          icon={Stethoscope}
          tone="clay"
        />
        <Stat
          label="Active slot"
          value={slotLabel(activeSlotId)}
          hint={`${slotBookings.length} ${slotBookings.length === 1 ? "therapy" : "therapies"} running`}
          icon={ClipboardList}
          tone="ink"
        />
      </div>

      <Card>
        <CardHeader
          title="Patient panel"
          subtitle="Care plans pulled from the demo data schema"
          icon={Users}
          action={
            <div className="flex flex-wrap gap-1.5">
              <FilterChip active={doctorId === "all"} onClick={() => setDoctorId("all")}>
                All
              </FilterChip>
              {Object.entries(DOCTORS).map(([id, name]) => (
                <FilterChip key={id} active={doctorId === id} onClick={() => setDoctorId(id)}>
                  {name}
                </FilterChip>
              ))}
            </div>
          }
        />
        <div className="grid gap-3 p-5 md:grid-cols-2">
          {visiblePatients.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState message="No patients assigned to this doctor yet." />
            </div>
          ) : (
            visiblePatients.map((patient) => {
              const room = patient.roomId ? lookups.roomById.get(patient.roomId) : null;
              const activeDiets = data.diets.filter(
                (diet) => diet.patientId === patient.id && diet.status === "active",
              );
              return (
                <article
                  key={patient.id}
                  className="rounded-xl border border-sand-200 bg-sand-50/40 p-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-moss-800 text-xs font-semibold text-moss-50">
                      {initials(patient.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-ink">
                          {patient.name}
                        </p>
                        <PatientStatusBadge status={patient.status} />
                      </div>
                      <p className="text-[11px] text-ink-soft/75">
                        {patient.age} yrs · {patient.gender} · {patient.phone}
                      </p>
                      <p className="mt-2 text-xs text-ink">{patient.primaryConcern}</p>
                      <p className="mt-1 text-[11px] text-ink-soft/75">
                        {room ? `Room ${room.number} · ${room.name}` : "No room"} · admitted{" "}
                        {formatDate(patient.admittedOn)}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {patient.therapyIds.map((therapyId) => (
                          <Badge key={therapyId} tone="moss">
                            {lookups.therapyById.get(therapyId)?.name ?? therapyId}
                          </Badge>
                        ))}
                      </div>
                      {activeDiets.length > 0 ? (
                        <p className="mt-2 text-[11px] leading-relaxed text-ink-soft/70">
                          Diet:{" "}
                          {activeDiets
                            .map((diet) => `${diet.meal} — ${diet.label}`)
                            .join(" · ")}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Therapy floor · current slot"
            subtitle={slotLabel(activeSlotId)}
            icon={ClipboardList}
          />
          <div className="space-y-2 p-4">
            {slotBookings.length === 0 ? (
              <EmptyState message="Nothing scheduled in this slot." />
            ) : (
              slotBookings.map((booking) => {
                const patient = lookups.patientById.get(booking.patientId);
                return (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-sand-200 bg-white px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {patient?.name ?? "Unknown patient"}
                      </p>
                      <p className="truncate text-[11px] text-ink-soft/75">
                        {lookups.therapyById.get(booking.therapyId)?.name} ·{" "}
                        {booking.therapist}
                      </p>
                    </div>
                    <Badge tone={booking.status === "completed" ? "ink" : "moss"}>
                      {booking.status}
                    </Badge>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Room readiness"
            subtitle="Where the next consultation can happen"
            icon={Stethoscope}
          />
          <div className="divide-y divide-sand-200/70">
            {consultationRooms.map((room) => (
              <div key={room.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">{room.name}</p>
                  <p className="text-[11px] text-ink-soft/75">Floor {room.floor}</p>
                </div>
                <RoomStatusBadge status={room.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
        active
          ? "border-moss-700 bg-moss-800 text-moss-50"
          : "border-sand-200 bg-white text-ink-soft hover:border-moss-300",
      )}
    >
      {children}
    </button>
  );
}
