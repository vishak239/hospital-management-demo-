"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Leaf, Stethoscope, UtensilsCrossed } from "lucide-react";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/kit";
import { DOCTORS } from "@/lib/seed";
import { buildLookups } from "@/lib/lookups";
import { slotLabel } from "@/lib/slots";
import { cn, formatDate, initials, titleCase } from "@/lib/utils";
import { BookingStatusBadge, PatientStatusBadge } from "./shared";

export function PatientView() {
  const { data } = useDemoData();
  const lookups = useMemo(() => buildLookups(data), [data]);
  const [selectedId, setSelectedId] = useState(data.patients[0]?.id ?? "");

  const patient = lookups.patientById.get(selectedId) ?? data.patients[0];
  const room = patient?.roomId ? lookups.roomById.get(patient.roomId) : null;
  const myBookings = data.bookings
    .filter((booking) => booking.patientId === patient?.id && booking.status !== "cancelled")
    .sort((a, b) => a.slotId.localeCompare(b.slotId));
  const myDiets = patient
    ? data.diets.filter((diet) => diet.patientId === patient.id)
    : [];
  const myTherapies = patient
    ? patient.therapyIds
        .map((therapyId) => lookups.therapyById.get(therapyId))
        .filter((therapy): therapy is NonNullable<typeof therapy> => Boolean(therapy))
    : [];
  const meals = ["breakfast", "lunch", "dinner", "drink"] as const;

  if (!patient) {
    return <EmptyState message="No patient profiles in the demo store." />;
  }

  return (
    <div className="space-y-6">
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
        {data.patients.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setSelectedId(entry.id)}
            aria-pressed={entry.id === patient.id}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left transition",
              entry.id === patient.id
                ? "border-moss-700 bg-moss-800 text-moss-50"
                : "border-sand-200 bg-white/80 text-ink-soft hover:border-moss-300",
            )}
          >
            <span
              className={cn(
                "grid size-7 place-items-center rounded-full text-[10px] font-semibold",
                entry.id === patient.id
                  ? "bg-moss-50/15 text-moss-50"
                  : "bg-moss-100 text-moss-700",
              )}
            >
              {initials(entry.name)}
            </span>
            <span className="text-xs font-medium">{entry.name}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader title="My profile" subtitle="Registered with Sattva" icon={Stethoscope} />
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-14 place-items-center rounded-2xl bg-moss-800 font-display text-lg font-semibold text-moss-50">
                {initials(patient.name)}
              </span>
              <div>
                <p className="font-display text-lg font-semibold text-ink">
                  {patient.name}
                </p>
                <p className="text-xs text-ink-soft/75">
                  {patient.age} yrs · {titleCase(patient.gender)} · {patient.phone}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-sand-50 p-3">
              <p className="text-[11px] uppercase tracking-[0.14em] text-ink-soft/70">
                Primary concern
              </p>
              <p className="mt-1 text-sm text-ink">{patient.primaryConcern}</p>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-ink-soft/70">Doctor</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {DOCTORS[patient.doctorId] ?? "Unassigned"}
                </dd>
              </div>
              <div>
                <dt className="text-ink-soft/70">Room</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {room ? `Room ${room.number} · ${room.name}` : "Day-care"}
                </dd>
              </div>
              <div>
                <dt className="text-ink-soft/70">Admitted</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {formatDate(patient.admittedOn)}
                </dd>
              </div>
              <div>
                <dt className="text-ink-soft/70">Status</dt>
                <dd className="mt-1">
                  <PatientStatusBadge status={patient.status} />
                </dd>
              </div>
            </dl>

            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-ink-soft/70">
                Prescribed therapies
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {myTherapies.map((therapy) => (
                  <Badge key={therapy.id} tone="moss">
                    {therapy.name} · {therapy.durationMin} min
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-ink-soft/70">
                Diet plan today
              </p>
              <ul className="mt-2 space-y-1.5">
                {myDiets.length === 0 ? (
                  <li className="text-[11px] text-ink-soft/60">No diet prescribed yet.</li>
                ) : (
                  myDiets.map((diet) => (
                    <li
                      key={diet.id}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg bg-sand-50 px-2.5 py-1.5 text-xs",
                        diet.status === "cancelled" && "opacity-60",
                      )}
                    >
                      <span
                        className={cn(
                          "text-ink",
                          diet.status === "cancelled" && "line-through",
                        )}
                      >
                        {diet.label}
                      </span>
                      <span className="shrink-0 text-[10px] uppercase tracking-wide text-ink-soft/60">
                        {diet.meal} · {diet.time}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="My therapy schedule"
              subtitle="Today's Panchakarma sessions"
              icon={CalendarDays}
            />
            <div className="space-y-2 p-4">
              {myBookings.length === 0 ? (
                <EmptyState message="No sessions booked yet." />
              ) : (
                myBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-sand-200 bg-white px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">
                        {lookups.therapyById.get(booking.therapyId)?.name}
                      </p>
                      <p className="text-[11px] text-ink-soft/75">
                        {slotLabel(booking.slotId)} ·{" "}
                        {lookups.roomById.get(booking.roomId)?.name} · {booking.therapist}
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
              title="My sattvic menu"
              subtitle="Kichadi, millets, greens and herbal drinks"
              icon={UtensilsCrossed}
              action={<Badge tone="sand">{data.menuItems.length} items</Badge>}
            />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              {meals.map((meal) => (
                <div key={meal}>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-moss-700">
                    {meal === "drink" ? "Drinks" : titleCase(meal)}
                  </p>
                  <ul className="space-y-1.5">
                    {data.menuItems
                      .filter((item) => item.meal === meal)
                      .map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-sand-50 px-2.5 py-1.5 text-xs text-ink"
                        >
                          <span className="flex items-center gap-1.5">
                            <Leaf className="size-3 text-moss-500" />
                            {item.name}
                          </span>
                          <span className="shrink-0 tabular-nums text-[10px] text-ink-soft/70">
                            {item.calories} kcal
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
