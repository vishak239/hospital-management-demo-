"use client";

import { useMemo } from "react";
import { BedDouble, ClipboardList, UtensilsCrossed, Users } from "lucide-react";
import { CommandBar } from "@/components/command-bar";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, EmptyState, Stat } from "@/components/ui/kit";
import { buildLookups } from "@/lib/lookups";
import { formatDate, initials } from "@/lib/utils";
import { RoomStatusBadge } from "./shared";

export function NurseView() {
  const { data } = useDemoData();
  const lookups = useMemo(() => buildLookups(data), [data]);

  const inpatients = data.patients.filter((patient) => patient.status === "inpatient");
  const wards = data.rooms.filter((room) => room.kind === "ward");
  const freeBeds = wards.reduce(
    (total, room) => total + Math.max(0, room.capacity - room.patientIds.length),
    0,
  );
  const activeDiets = data.diets.filter((diet) => diet.status === "active");
  const admissions = [...inpatients].sort((a, b) => b.admittedOn.localeCompare(a.admittedOn));

  return (
    <div className="space-y-6">
      <CommandBar surface="Nurse Intake" />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Admitted patients"
          value={String(inpatients.length)}
          hint={`${wards.length} wards on the intake board`}
          icon={Users}
        />
        <Stat
          label="Free beds"
          value={String(freeBeds)}
          hint="Across all wards"
          icon={BedDouble}
          tone="clay"
        />
        <Stat
          label="Active diet items"
          value={String(activeDiets.length)}
          hint="Kitchen is preparing these today"
          icon={UtensilsCrossed}
          tone="ink"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader
            title="Bed board"
            subtitle="Ward occupancy for intake and handover"
            icon={BedDouble}
          />
          <div className="divide-y divide-sand-200/70">
            {wards.map((room) => {
              const occupants = room.patientIds
                .map((id) => lookups.patientById.get(id))
                .filter((patient): patient is NonNullable<typeof patient> => Boolean(patient));
              return (
                <div key={room.id} className="px-5 py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-ink">
                        Room {room.number} · {room.name}
                      </p>
                      <p className="text-[11px] text-ink-soft/75">
                        {occupants.length}/{room.capacity} beds used
                      </p>
                    </div>
                    <RoomStatusBadge status={room.status} />
                  </div>
                  {occupants.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {occupants.map((patient) => (
                        <Badge key={patient.id} tone="sand">
                          {initials(patient.name)} · {patient.name}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] text-ink-soft/60">Ready for intake</p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Today's intake"
            subtitle="Newest admissions first"
            icon={ClipboardList}
          />
          <div className="divide-y divide-sand-200/70">
            {admissions.length === 0 ? (
              <div className="p-4">
                <EmptyState message="No inpatients on the board." />
              </div>
            ) : (
              admissions.map((patient) => {
                const room = patient.roomId ? lookups.roomById.get(patient.roomId) : null;
                const dietCount = data.diets.filter(
                  (diet) => diet.patientId === patient.id && diet.status === "active",
                ).length;
                return (
                  <div key={patient.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-ink">{patient.name}</p>
                      <Badge tone="moss">
                        Room {room?.number ?? "—"}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-ink-soft/75">
                      {patient.primaryConcern} · admitted {formatDate(patient.admittedOn)}
                      {patient.plannedDays ? ` · ${patient.plannedDays} day plan` : ""}
                    </p>
                    <p className="mt-1 text-[11px] text-ink-soft/60">
                      {dietCount} active diet item{dietCount === 1 ? "" : "s"} ·{" "}
                      {patient.therapyIds.length} therap
                      {patient.therapyIds.length === 1 ? "y" : "ies"}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
