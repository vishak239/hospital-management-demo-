"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CalendarPlus, CheckCircle2, DoorOpen, Users } from "lucide-react";
import { CommandBar } from "@/components/command-bar";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, EmptyState, Stat } from "@/components/ui/kit";
import { buildLookups } from "@/lib/lookups";
import { slotLabel, TIME_SLOTS } from "@/lib/slots";
import { formatDate, initials } from "@/lib/utils";
import { PatientStatusBadge, RoomStatusBadge } from "./shared";

const fieldClass =
  "w-full rounded-lg border border-sand-300 bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-moss-500 focus:ring-2 focus:ring-moss-100";

export function ReceptionView() {
  const { data, activeSlotId, scheduleBooking } = useDemoData();
  const lookups = useMemo(() => buildLookups(data), [data]);

  const [patientId, setPatientId] = useState(data.patients[0]?.id ?? "");
  const [therapyId, setTherapyId] = useState(data.therapies[0]?.id ?? "");
  const [slotId, setSlotId] = useState(activeSlotId);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const availableRooms = data.rooms.filter((room) => room.status !== "maintenance");

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const therapy = lookups.therapyById.get(therapyId);
    const room = availableRooms.find((candidate) => candidate.kind === therapy?.roomKind);

    if (!room) {
      setFeedback({ ok: false, message: "No therapy room is free for this treatment." });
      return;
    }

    const result = scheduleBooking({
      patientId,
      therapyId,
      roomId: room.id,
      slotId,
      therapist: "Front desk booking",
    });

    setFeedback(
      result.ok
        ? {
            ok: true,
            message: `${lookups.patientById.get(patientId)?.name} booked for ${
              therapy?.name
            } at ${slotLabel(slotId)} in ${room.name}.`,
          }
        : { ok: false, message: result.error ?? "Could not create the booking." },
    );
  }

  return (
    <div className="space-y-6">
      <CommandBar surface="Reception & Rooms" />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Rooms ready"
          value={String(data.rooms.filter((room) => room.status === "available").length)}
          hint={`${data.rooms.length} rooms on the floor map`}
          icon={DoorOpen}
        />
        <Stat
          label="Patients on register"
          value={String(data.patients.length)}
          hint={`${data.patients.filter((patient) => patient.status === "inpatient").length} admitted`}
          icon={Users}
          tone="clay"
        />
        <Stat
          label="Slot being filled"
          value={slotLabel(activeSlotId)}
          hint="Change it in the header bar"
          icon={CalendarPlus}
          tone="ink"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <Card>
          <CardHeader
            title="Book a therapy"
            subtitle="Front-desk booking writes into the shared demo store"
            icon={CalendarPlus}
          />
          <form onSubmit={handleSubmit} className="space-y-4 p-5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-soft">Patient</span>
              <select
                className={fieldClass}
                value={patientId}
                onChange={(event) => setPatientId(event.target.value)}
              >
                {data.patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.name} — {patient.primaryConcern}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-soft">Therapy</span>
              <select
                className={fieldClass}
                value={therapyId}
                onChange={(event) => setTherapyId(event.target.value)}
              >
                {data.therapies.map((therapy) => (
                  <option key={therapy.id} value={therapy.id}>
                    {therapy.name} · {therapy.durationMin} min
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-soft">Time slot</span>
              <select
                className={fieldClass}
                value={slotId}
                onChange={(event) => setSlotId(event.target.value)}
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="submit"
              className="w-full rounded-xl bg-moss-800 px-4 py-2.5 text-sm font-medium text-moss-50 transition hover:bg-moss-700"
            >
              Confirm booking
            </button>

            {feedback ? (
              <p
                role="status"
                className={`flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs ${
                  feedback.ok
                    ? "bg-moss-50 text-moss-700 ring-1 ring-moss-200"
                    : "bg-clay-100 text-clay-600 ring-1 ring-clay-400/40"
                }`}
              >
                {feedback.ok ? (
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
                ) : (
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                )}
                {feedback.message}
              </p>
            ) : null}
          </form>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Room board"
              subtitle="Live availability across all floors"
              icon={DoorOpen}
            />
            <div className="max-h-80 divide-y divide-sand-200/70 overflow-y-auto">
              {data.rooms.map((room) => (
                <div key={room.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      Room {room.number} · {room.name}
                    </p>
                    <p className="text-[11px] text-ink-soft/75">
                      Floor {room.floor} · {room.capacity} bed{room.capacity > 1 ? "s" : ""}
                    </p>
                  </div>
                  <RoomStatusBadge status={room.status} />
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Patient directory"
              subtitle="Contacts and current rooming"
              icon={Users}
            />
            <div className="divide-y divide-sand-200/70">
              {data.patients.length === 0 ? (
                <div className="p-4">
                  <EmptyState message="No patients on the register." />
                </div>
              ) : (
                data.patients.map((patient) => (
                  <div
                    key={patient.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-moss-100 text-[10px] font-semibold text-moss-700">
                        {initials(patient.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {patient.name}
                        </p>
                        <p className="text-[11px] text-ink-soft/75">
                          {patient.phone} · admitted {formatDate(patient.admittedOn)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone="sand">
                        {patient.roomId
                          ? `Room ${lookups.roomById.get(patient.roomId)?.number ?? "—"}`
                          : "Unassigned"}
                      </Badge>
                      <PatientStatusBadge status={patient.status} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
