"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  BedDouble,
  CalendarClock,
  ClipboardList,
  Sparkles,
  Stethoscope,
  UtensilsCrossed,
} from "lucide-react";
import { CommandBar } from "@/components/command-bar";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, EmptyState, type Tone } from "@/components/ui/kit";
import {
  dayOfStay,
  formatBp,
  formatSugar,
  formatWeight,
  isAllergyRecorded,
} from "@/lib/clinical";
import { buildLookups } from "@/lib/lookups";
import { slotStartLabel } from "@/lib/slots";
import type { Booking, DemoData, DietItem, MealWindow, Patient } from "@/lib/types";
import { cn, formatDate, initials } from "@/lib/utils";
import { PatientStatusBadge } from "./shared";

const WINDOWS: Array<{ id: MealWindow; label: string; hint: string }> = [
  { id: "morning", label: "Morning", hint: "08:00 – 12:00" },
  { id: "afternoon", label: "Afternoon", hint: "12:00 – 16:00" },
  { id: "evening", label: "Evening", hint: "16:00 – 19:00" },
];

const WINDOW_RANGE: Record<MealWindow, [number, number]> = {
  morning: [8, 12],
  afternoon: [12, 16],
  evening: [16, 19],
};

interface TimetableEntry {
  id: string;
  time: string;
  kind: "diet" | "therapy";
  title: string;
  meta: string;
  tone: Tone;
  cancelled: boolean;
}

function windowForSlot(slotId: string): MealWindow {
  const hour = Number(slotId.replace("slot-", ""));
  if (hour < 12) return "morning";
  if (hour < 16) return "afternoon";
  return "evening";
}

function buildTimetable(data: DemoData, patient: Patient): Record<MealWindow, TimetableEntry[]> {
  const entries: Record<MealWindow, TimetableEntry[]> = {
    morning: [],
    afternoon: [],
    evening: [],
  };

  data.diets
    .filter((diet: DietItem) => diet.patientId === patient.id)
    .forEach((diet) => {
      entries[diet.meal].push({
        id: diet.id,
        time: diet.time,
        kind: "diet",
        title: diet.label,
        meta: "Diet order",
        tone: diet.status === "active" ? "moss" : "sand",
        cancelled: diet.status === "cancelled",
      });
    });

  data.bookings
    .filter((booking: Booking) => booking.patientId === patient.id)
    .forEach((booking) => {
      const therapy = data.therapies.find((item) => item.id === booking.therapyId);
      const room = data.rooms.find((item) => item.id === booking.roomId);
      entries[windowForSlot(booking.slotId)].push({
        id: booking.id,
        time: booking.time ?? slotStartLabel(booking.slotId),
        kind: "therapy",
        title: therapy?.name ?? "Therapy",
        meta: `${therapy?.durationMin ?? 0} min · Room ${room?.number ?? "—"} · ${booking.therapist}`,
        tone:
          booking.status === "completed" ? "ink" : booking.status === "cancelled" ? "sand" : "moss",
        cancelled: booking.status === "cancelled",
      });
    });

  for (const window of Object.keys(entries) as MealWindow[]) {
    entries[window].sort((a, b) => a.time.localeCompare(b.time));
  }

  return entries;
}

export function DoctorView() {
  const { data, focusPatientId, setFocusPatientId } = useDemoData();
  const lookups = useMemo(() => buildLookups(data), [data]);
  const today = new Date().toISOString().slice(0, 10);

  const admitted = data.patients.filter((patient) => patient.status === "inpatient");
  const withDoctor = data.patients.filter(
    (patient) => patient.status === "pre_consult" && patient.queueStage === "with_doctor",
  );
  const roster = [...withDoctor, ...admitted];

  const selected =
    roster.find((patient) => patient.id === focusPatientId) ?? roster[0] ?? null;

  const timetable = selected ? buildTimetable(data, selected) : null;
  const selectedRoom = selected?.roomId ? lookups.roomById.get(selected.roomId) : null;
  const selectedStay = selected ? dayOfStay(selected, today) : null;

  const scheduledToday = data.bookings.filter((booking) => booking.status === "scheduled").length;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-sand-200/80 bg-white/85 px-5 py-4 shadow-panel">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-soft/60">
            Active patients
          </p>
          <p className="mt-1 font-display text-2xl font-semibold text-ink">{admitted.length}</p>
          <p className="text-[11px] text-ink-soft/70">Admitted and under a plan</p>
        </div>
        <div className="rounded-2xl border border-sand-200/80 bg-white/85 px-5 py-4 shadow-panel">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-soft/60">
            Sent by nurse
          </p>
          <p className="mt-1 font-display text-2xl font-semibold text-ink">{withDoctor.length}</p>
          <p className="text-[11px] text-ink-soft/70">Waiting for a diet & therapy plan</p>
        </div>
        <div className="rounded-2xl border border-sand-200/80 bg-white/85 px-5 py-4 shadow-panel">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-soft/60">
            Therapies scheduled
          </p>
          <p className="mt-1 font-display text-2xl font-semibold text-ink">{scheduledToday}</p>
          <p className="text-[11px] text-ink-soft/70">Across the whole floor today</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[20rem_1fr] xl:grid-cols-[22rem_1fr]">
        <Card className="h-fit overflow-hidden">
          <CardHeader
            title="Active patients"
            subtitle="Room, day of stay and vitals"
            icon={BedDouble}
            action={<Badge tone="sand">{roster.length}</Badge>}
          />
          {roster.length === 0 ? (
            <div className="p-5">
              <EmptyState message="No patients on the board yet." />
            </div>
          ) : (
            <ul className="max-h-[38rem] divide-y divide-sand-200/70 overflow-y-auto">
              {roster.map((patient) => {
                const room = patient.roomId ? lookups.roomById.get(patient.roomId) : null;
                const stay = dayOfStay(patient, today);
                const isSelected = selected?.id === patient.id;
                const queued = patient.status === "pre_consult";

                return (
                  <li key={patient.id}>
                    <button
                      type="button"
                      onClick={() => setFocusPatientId(patient.id)}
                      className={cn(
                        "w-full border-l-2 px-4 py-3 text-left transition",
                        isSelected
                          ? "border-moss-700 bg-moss-50/70"
                          : "border-transparent hover:bg-sand-50",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="grid size-8 place-items-center rounded-full bg-white text-[10px] font-semibold text-moss-700 ring-1 ring-moss-100">
                            {initials(patient.name)}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-ink">{patient.name}</p>
                            <p className="text-[10px] uppercase tracking-[0.12em] text-ink-soft/60">
                              {room ? `Room ${room.number}` : "Queue"} ·{" "}
                              {queued
                                ? `Checked in ${patient.checkedInAt ?? ""}`
                                : `Day ${stay.day}${stay.total ? ` of ${stay.total}` : ""}`}
                            </p>
                          </div>
                        </div>
                        <PatientStatusBadge status={patient.status} />
                      </div>

                      <p className="mt-1.5 text-[11px] text-ink-soft/80">{patient.primaryConcern}</p>
                      <p className="mt-1 text-[10px] leading-relaxed text-ink-soft/65">
                        BP {formatBp(patient.admissionVitals.bp)} →{" "}
                        {formatBp(patient.currentVitals.bp)} · Sugar{" "}
                        {formatSugar(patient.admissionVitals.sugar)} →{" "}
                        {formatSugar(patient.currentVitals.sugar)} ·{" "}
                        {formatWeight(patient.admissionVitals.weight)} →{" "}
                        {formatWeight(patient.currentVitals.weight)} kg
                      </p>
                      {isAllergyRecorded(patient.allergies) ? (
                        <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-clay-100 px-1.5 py-0.5 text-[10px] text-clay-600">
                          <AlertTriangle className="size-2.5" />
                          {patient.allergies}
                        </p>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden">
          {selected && timetable && selectedStay ? (
            <>
              <header className="border-b border-sand-200/70 px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-semibold tracking-tight text-ink">
                        {selected.name}
                      </h2>
                      <Badge tone="moss">
                        {selectedRoom ? `Room ${selectedRoom.number}` : "Not admitted"}
                      </Badge>
                      <span className="text-[11px] text-ink-soft/70">
                        {selected.age} yrs · {selected.primaryConcern}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-ink-soft/70">
                      {selected.status === "pre_consult"
                        ? `Checked in at ${selected.checkedInAt ?? "—"} · awaiting plan`
                        : `Day ${selectedStay.day}${
                            selectedStay.total ? ` of ${selectedStay.total}` : ""
                          } · admitted ${formatDate(selected.admittedOn)}`}
                      {isAllergyRecorded(selected.allergies)
                        ? ` · Allergy: ${selected.allergies}`
                        : " · No known allergies"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="sand">BP {formatBp(selected.currentVitals.bp)}</Badge>
                    <Badge tone="sand">Sugar {formatSugar(selected.currentVitals.sugar)}</Badge>
                    <Badge tone="sand">
                      {formatWeight(selected.currentVitals.weight)} kg
                    </Badge>
                  </div>
                </div>
              </header>

              <div className="px-5 pt-4">
                <CommandBar
                  surface="Doctor Command"
                  placeholder={`e.g. “Change Room ${selectedRoom?.number ?? "102"} morning diet to Bottle Gourd juice”`}
                />
              </div>

              <div className="grid gap-4 p-5 sm:grid-cols-3">
                {WINDOWS.map((window) => {
                  const entries = timetable[window.id];
                  return (
                    <section key={window.id} className="rounded-xl bg-sand-50/70 p-3">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-moss-700">
                          {window.label}
                        </p>
                        <span className="text-[10px] text-ink-soft/55">{window.hint}</span>
                      </div>
                      {entries.length === 0 ? (
                        <p className="mt-2 rounded-lg border border-dashed border-sand-300 px-2.5 py-3 text-[11px] text-ink-soft/60">
                          Nothing planned
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-1.5">
                          {entries.map((entry) => (
                            <li
                              key={entry.id}
                              className={cn(
                                "rounded-lg border border-sand-200 bg-white px-2.5 py-1.5",
                                entry.cancelled && "opacity-60",
                              )}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="flex items-center gap-1 text-[10px] font-medium text-moss-700">
                                  {entry.kind === "diet" ? (
                                    <UtensilsCrossed className="size-2.5" />
                                  ) : (
                                    <Sparkles className="size-2.5" />
                                  )}
                                  {entry.time}
                                </span>
                                <Badge tone={entry.tone}>
                                  {entry.cancelled
                                    ? "Cancelled"
                                    : entry.kind === "diet"
                                      ? "Diet"
                                      : "Therapy"}
                                </Badge>
                              </div>
                              <p
                                className={cn(
                                  "mt-0.5 text-xs font-medium text-ink",
                                  entry.cancelled && "line-through",
                                )}
                              >
                                {entry.title}
                              </p>
                              <p className="text-[10px] text-ink-soft/65">{entry.meta}</p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  );
                })}
              </div>

              {selected.status === "pre_consult" ? (
                <div className="mx-5 mb-5 flex items-start gap-2 rounded-xl bg-clay-100/60 px-3 py-2.5 text-[11px] text-clay-600">
                  <ClipboardList className="mt-0.5 size-3.5 shrink-0" />
                  <p>
                    No plan yet. Speak something like “Admit {selected.name.split(" ")[0]} in Room
                    103 for 4 days for {selected.primaryConcern.toLowerCase()}” or add a therapy
                    with “add 10:30 AM Mud Bath”.
                  </p>
                </div>
              ) : null}

              <footer className="flex flex-wrap items-center gap-3 border-t border-sand-200/70 px-5 py-3 text-[11px] text-ink-soft/60">
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="size-3" />
                  {WINDOW_RANGE.morning[0]}:00 – {WINDOW_RANGE.evening[1]}:00 clinic day
                </span>
                <span className="inline-flex items-center gap-1">
                  <Stethoscope className="size-3" />
                  Updates dispatch to Kitchen and Therapy instantly
                </span>
              </footer>
            </>
          ) : (
            <div className="p-6">
              <EmptyState message="Send a patient from the nurse queue to start a plan." />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
