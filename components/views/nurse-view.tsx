"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  BedDouble,
  ClipboardPlus,
  Stethoscope,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { CommandBar } from "@/components/command-bar";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, EmptyState, Stat } from "@/components/ui/kit";
import { formatBp, formatSugar, formatWeight, isAllergyRecorded } from "@/lib/clinical";
import { buildLookups } from "@/lib/lookups";
import { cn, initials } from "@/lib/utils";
import { RoomStatusBadge } from "./shared";

const EMPTY_FORM = {
  name: "",
  age: "",
  condition: "",
  bp: "",
  sugar: "",
  weight: "",
  allergies: "",
};

type FormState = typeof EMPTY_FORM;

const FIELDS: Array<{
  key: keyof FormState;
  label: string;
  placeholder: string;
  type: "text" | "number";
  width: string;
}> = [
  { key: "name", label: "Name", placeholder: "Sneha Krishnan", type: "text", width: "xl:col-span-2" },
  { key: "age", label: "Age", placeholder: "31", type: "number", width: "" },
  { key: "condition", label: "Condition", placeholder: "Insomnia", type: "text", width: "xl:col-span-2" },
  { key: "bp", label: "BP", placeholder: "120/80", type: "text", width: "" },
  { key: "sugar", label: "Fasting sugar", placeholder: "92", type: "number", width: "" },
  { key: "weight", label: "Weight (kg)", placeholder: "57.3", type: "number", width: "" },
  { key: "allergies", label: "Allergies", placeholder: "None", type: "text", width: "" },
];

export function NurseView() {
  const { data, checkInPatient, sendToDoctor } = useDemoData();
  const lookups = useMemo(() => buildLookups(data), [data]);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(
    null,
  );

  const inpatients = data.patients.filter((patient) => patient.status === "inpatient");
  const queue = data.patients
    .filter((patient) => patient.status === "pre_consult")
    .sort((a, b) => (a.checkedInAt ?? "").localeCompare(b.checkedInAt ?? ""));
  const waiting = queue.filter((patient) => patient.queueStage !== "with_doctor");
  const wards = data.rooms.filter((room) => room.kind === "ward");
  const freeBeds = wards.reduce(
    (total, room) => total + Math.max(0, room.capacity - room.patientIds.length),
    0,
  );
  const activeDiets = data.diets.filter((diet) => diet.status === "active");

  function update(key: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = checkInPatient({
      name: form.name,
      age: Number(form.age),
      condition: form.condition,
      bp: form.bp,
      sugar: Number(form.sugar),
      weight: Number(form.weight),
      allergies: form.allergies,
    });

    if (!result.ok) {
      setFeedback({ kind: "error", message: result.error ?? "Could not check in this patient." });
      return;
    }

    setFeedback({
      kind: "success",
      message: `${form.name.trim()} checked in and queued for the doctor.`,
    });
    setForm(EMPTY_FORM);
  }

  return (
    <div className="space-y-6">
      <CommandBar surface="Nurse Intake" />

      <Card>
        <CardHeader
          title="Quick intake"
          subtitle="One row for walk-ins — vitals are carried into the doctor's chart"
          icon={ClipboardPlus}
          action={
            <button
              type="submit"
              form="quick-intake"
              className="inline-flex items-center gap-1.5 rounded-xl bg-moss-800 px-3.5 py-2 text-xs font-medium text-moss-50 transition hover:bg-moss-700"
            >
              Check in
              <ArrowRight className="size-3.5" />
            </button>
          }
        />
        <form id="quick-intake" onSubmit={handleSubmit} className="p-5">
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 xl:grid-cols-9">
            {FIELDS.map((field) => (
              <label key={field.key} className={cn("block", field.width)}>
                <span className="mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-ink-soft/60">
                  {field.label}
                </span>
                <input
                  type={field.type}
                  value={form[field.key]}
                  onChange={(event) => update(field.key, event.target.value)}
                  placeholder={field.placeholder}
                  step={field.type === "number" ? "any" : undefined}
                  className="w-full rounded-lg border border-sand-300 bg-white px-2.5 py-1.5 text-xs text-ink outline-none transition focus:border-moss-400 focus:ring-2 focus:ring-moss-100"
                />
              </label>
            ))}
          </div>

          {feedback ? (
            <p
              role="status"
              className={cn(
                "mt-3 rounded-lg px-3 py-2 text-[11px]",
                feedback.kind === "success"
                  ? "bg-moss-50 text-moss-700 ring-1 ring-moss-200"
                  : "bg-clay-100 text-clay-600 ring-1 ring-clay-400/40",
              )}
            >
              {feedback.message}
            </p>
          ) : null}
        </form>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Pre-consultation queue"
          value={String(waiting.length)}
          hint={`${queue.length} checked in today`}
          icon={ClipboardPlus}
          tone="clay"
        />
        <Stat
          label="Admitted patients"
          value={String(inpatients.length)}
          hint={`${wards.length} wards on the intake board`}
          icon={Users}
        />
        <Stat
          label="Active diet items"
          value={String(activeDiets.length)}
          hint="Kitchen is preparing these today"
          icon={UtensilsCrossed}
          tone="ink"
        />
      </div>

      <Card>
        <CardHeader
          title="Pre-consultation queue"
          subtitle="Checked in, waiting for a diet & therapy plan"
          icon={Stethoscope}
          action={<Badge tone="clay">{queue.length} in queue</Badge>}
        />
        {queue.length === 0 ? (
          <div className="p-5">
            <EmptyState message="Nobody is waiting. Check in a walk-in above or speak a command." />
          </div>
        ) : (
          <ul className="divide-y divide-sand-200/70">
            {queue.map((patient) => {
              const withDoctor = patient.queueStage === "with_doctor";
              return (
                <li
                  key={patient.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-moss-50 text-[11px] font-semibold text-moss-700 ring-1 ring-moss-100">
                      {initials(patient.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-medium text-ink">{patient.name}</p>
                        <span className="text-[11px] text-ink-soft/70">
                          {patient.age} yrs · {patient.primaryConcern}
                        </span>
                        {isAllergyRecorded(patient.allergies) ? (
                          <Badge tone="clay">Allergy: {patient.allergies}</Badge>
                        ) : null}
                        {withDoctor ? <Badge tone="moss">With doctor</Badge> : null}
                      </div>
                      <p className="mt-1 text-[11px] text-ink-soft/70">
                        BP {formatBp(patient.currentVitals.bp)} · Sugar{" "}
                        {formatSugar(patient.currentVitals.sugar)} · Weight{" "}
                        {formatWeight(patient.currentVitals.weight)} kg
                        {patient.checkedInAt ? ` · checked in ${patient.checkedInAt}` : ""}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => sendToDoctor(patient.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-moss-300 bg-white px-3 py-1.5 text-xs font-medium text-moss-700 transition hover:bg-moss-50"
                  >
                    <Stethoscope className="size-3.5" />
                    {withDoctor ? "Open chart" : "Send to Doctor"}
                    <ArrowRight className="size-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader
          title="Bed board"
          subtitle={`${freeBeds} free beds across the wards`}
          icon={BedDouble}
        />
        <div className="grid gap-0 sm:grid-cols-2">
          {wards.map((room) => {
            const occupants = room.patientIds
              .map((id) => lookups.patientById.get(id))
              .filter((patient): patient is NonNullable<typeof patient> => Boolean(patient));
            return (
              <div key={room.id} className="border-b border-sand-200/70 px-5 py-3.5 sm:border-r">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-ink">
                    Room {room.number} · {room.name}
                  </p>
                  <RoomStatusBadge status={room.status} />
                </div>
                <p className="text-[11px] text-ink-soft/70">
                  {occupants.length}/{room.capacity} beds used
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {occupants.length > 0 ? (
                    occupants.map((patient) => (
                      <Badge key={patient.id} tone="sand">
                        {patient.name}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-[11px] text-ink-soft/55">Ready for intake</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
