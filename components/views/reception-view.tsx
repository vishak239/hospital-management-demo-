"use client";

import { useMemo, useState } from "react";
import {
  BedDouble,
  CalendarPlus,
  DoorOpen,
  LogOut,
  ReceiptIndianRupee,
  Undo2,
  Users,
} from "lucide-react";
import { CommandBar } from "@/components/command-bar";
import { RoomCard } from "@/components/reception/room-card";
import { RoomDrawer } from "@/components/reception/room-drawer";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/kit";
import { buildBill } from "@/lib/billing";
import { dayOfStay } from "@/lib/clinical";
import { buildLookups } from "@/lib/lookups";
import {
  occupancySummary,
  ROOM_CATEGORY_BLURB,
  ROOM_CATEGORY_LABEL,
  ROOM_CATEGORY_ORDER,
  roomsByCategory,
  wardRooms,
} from "@/lib/occupancy";
import { slotLabel, TIME_SLOTS } from "@/lib/slots";
import { cn, formatDate, inr } from "@/lib/utils";

const fieldClass =
  "w-full rounded-lg border border-sand-300 bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-moss-500 focus:ring-2 focus:ring-moss-100";

type Tab = "rooms" | "billing";

export function ReceptionView() {
  const { data, activeSlotId, scheduleBooking, cancelDischarge, completeDischarge } =
    useDemoData();
  const lookups = useMemo(() => buildLookups(data), [data]);
  const today = new Date().toISOString().slice(0, 10);

  const [tab, setTab] = useState<Tab>("rooms");
  const [openRoomId, setOpenRoomId] = useState<string | null>(null);

  const summary = occupancySummary(data, today);
  const openRoom = data.rooms.find((room) => room.id === openRoomId) ?? null;
  const pending = data.patients.filter(
    (patient) => patient.status === "inpatient" && patient.dischargePending,
  );

  const [patientId, setPatientId] = useState(data.patients[0]?.id ?? "");
  const [therapyId, setTherapyId] = useState(data.therapies[0]?.id ?? "");
  const [slotId, setSlotId] = useState(activeSlotId);
  const [bookingFeedback, setBookingFeedback] = useState<{ ok: boolean; message: string } | null>(
    null,
  );

  function handleBooking(event: React.FormEvent) {
    event.preventDefault();
    const therapy = lookups.therapyById.get(therapyId);
    const room = data.rooms.find(
      (candidate) =>
        candidate.kind === therapy?.roomKind &&
        candidate.status !== "maintenance" &&
        candidate.patientIds.length === 0,
    );

    if (!room) {
      setBookingFeedback({ ok: false, message: "No therapy room is free for this treatment." });
      return;
    }

    const result = scheduleBooking({
      patientId,
      therapyId,
      roomId: room.id,
      slotId,
      therapist: "Front desk booking",
    });

    setBookingFeedback(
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

  const cells = [
    {
      label: "Total beds",
      value: summary.totalBeds,
      hint: `${wardRooms(data).length} ward rooms across 3 categories`,
      icon: BedDouble,
      tone: "text-ink",
    },
    {
      label: "Occupied",
      value: summary.occupied,
      hint: `${summary.totalBeds > 0 ? Math.round((summary.occupied / summary.totalBeds) * 100) : 0}% of beds in use`,
      icon: Users,
      tone: "text-clay-600",
    },
    {
      label: "Vacant",
      value: summary.vacant,
      hint: "Ready to assign",
      icon: DoorOpen,
      tone: "text-moss-700",
    },
    {
      label: "Expected discharges",
      value: summary.expectedDischarges,
      hint: `${summary.pendingDischarges} pending · ${summary.endingToday} plan ends today`,
      icon: LogOut,
      tone: "text-amber-700",
    },
  ];

  return (
    <div className="space-y-5">
      <CommandBar surface="Reception & Rooms" />

      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 divide-y divide-sand-200/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {cells.map((cell) => (
            <div key={cell.label} className="flex items-start gap-3 px-5 py-4">
              <span className="mt-0.5 grid size-8 place-items-center rounded-lg bg-sand-100 text-ink-soft/70">
                <cell.icon className="size-4" />
              </span>
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-soft/60">
                  {cell.label}
                </p>
                <p className={cn("font-display text-2xl font-semibold leading-tight", cell.tone)}>
                  {cell.value}
                </p>
                <p className="text-[10px] text-ink-soft/65">{cell.hint}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl bg-sand-100 p-1">
          {(
            [
              { id: "rooms" as Tab, label: "Room grid" },
              { id: "billing" as Tab, label: "Billing & follow-up" },
            ] satisfies Array<{ id: Tab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition",
                tab === item.id
                  ? "bg-white text-ink shadow-sm"
                  : "text-ink-soft/70 hover:text-ink",
              )}
            >
              {item.label}
              {item.id === "billing" && pending.length > 0 ? (
                <span className="rounded-full bg-amber-200 px-1.5 text-[10px] font-semibold text-amber-800">
                  {pending.length}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.12em] text-ink-soft/55">
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-moss-400" /> Vacant
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-clay-400" /> Occupied
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-amber-400" /> Discharge pending
          </span>
        </div>
      </div>

      {tab === "rooms" ? (
        <>
          {ROOM_CATEGORY_ORDER.map((category) => {
            const rooms = roomsByCategory(data, category);
            const free = rooms.filter((room) => room.patientIds.length === 0).length;
            return (
              <section key={category} className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-moss-700">
                    {ROOM_CATEGORY_LABEL[category]}
                  </h2>
                  <p className="text-[11px] text-ink-soft/60">
                    {ROOM_CATEGORY_BLURB[category]} · {free} of {rooms.length} vacant
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {rooms.map((room) => (
                    <RoomCard
                      key={room.id}
                      room={room}
                      data={data}
                      today={today}
                      onOpen={setOpenRoomId}
                    />
                  ))}
                </div>
              </section>
            );
          })}

          <Card>
            <details className="group">
              <summary className="flex cursor-pointer items-center justify-between px-5 py-4 text-sm font-medium text-ink">
                <span className="inline-flex items-center gap-2">
                  <CalendarPlus className="size-4 text-moss-700" />
                  Book a therapy manually
                </span>
                <span className="text-[11px] font-normal text-ink-soft/60 group-open:hidden">
                  Front desk fallback
                </span>
              </summary>
              <form onSubmit={handleBooking} className="grid gap-3 border-t border-sand-200/70 px-5 py-4 sm:grid-cols-4">
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink-soft/60">
                    Patient
                  </span>
                  <select
                    value={patientId}
                    onChange={(event) => setPatientId(event.target.value)}
                    className={fieldClass}
                  >
                    {data.patients
                      .filter((patient) => patient.status !== "discharged")
                      .map((patient) => (
                        <option key={patient.id} value={patient.id}>
                          {patient.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink-soft/60">
                    Therapy
                  </span>
                  <select
                    value={therapyId}
                    onChange={(event) => setTherapyId(event.target.value)}
                    className={fieldClass}
                  >
                    {data.therapies.map((therapy) => (
                      <option key={therapy.id} value={therapy.id}>
                        {therapy.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink-soft/60">
                    Slot
                  </span>
                  <select
                    value={slotId}
                    onChange={(event) => setSlotId(event.target.value)}
                    className={fieldClass}
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-moss-800 px-3 py-2 text-sm font-medium text-moss-50 transition hover:bg-moss-700"
                  >
                    Book
                  </button>
                </div>
              </form>
              {bookingFeedback ? (
                <p
                  className={cn(
                    "mx-5 mb-4 rounded-lg px-3 py-2 text-[11px]",
                    bookingFeedback.ok
                      ? "bg-moss-50 text-moss-700 ring-1 ring-moss-200"
                      : "bg-clay-100 text-clay-600 ring-1 ring-clay-400/40",
                  )}
                >
                  {bookingFeedback.message}
                </p>
              ) : null}
            </details>
          </Card>
        </>
      ) : (
        <Card>
          <CardHeader
            title="Billing & follow-up"
            subtitle="Patients marked for discharge — settle and free the bed"
            icon={ReceiptIndianRupee}
            action={<Badge tone="sand">{pending.length} pending</Badge>}
          />
          {pending.length === 0 ? (
            <div className="p-5">
              <EmptyState message="No pending discharges. Open an occupied room and initiate one." />
            </div>
          ) : (
            <ul className="divide-y divide-sand-200/70">
              {pending.map((patient) => {
                const room = data.rooms.find((candidate) => candidate.id === patient.roomId);
                const bill = buildBill(data, patient, today);
                const stay = dayOfStay(patient, today);

                return (
                  <li key={patient.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-ink">
                          {patient.name}
                          <span className="ml-2 text-[11px] font-normal text-ink-soft/65">
                            Room {room?.number ?? "—"} · Day {stay.day}
                            {stay.total ? ` of ${stay.total}` : ""} · since{" "}
                            {formatDate(patient.admittedOn)}
                          </span>
                        </p>
                        <p className="text-[11px] text-ink-soft/70">{patient.primaryConcern}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-xl font-semibold text-ink">
                          {inr(bill.total)}
                        </p>
                        <p className="text-[10px] uppercase tracking-[0.12em] text-ink-soft/55">
                          total payable
                        </p>
                      </div>
                    </div>

                    <ul className="mt-2 grid gap-1 sm:grid-cols-3">
                      {bill.lines.map((line) => (
                        <li
                          key={line.label}
                          className="rounded-lg bg-sand-50 px-2.5 py-1.5 text-[10px] text-ink-soft/75"
                        >
                          <span className="font-medium text-ink">{line.label}</span>
                          <span className="block text-ink-soft/60">{line.detail}</span>
                          <span className="font-medium text-ink">{inr(line.amount)}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => completeDischarge(patient.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-moss-800 px-3 py-1.5 text-[11px] font-medium text-moss-50 transition hover:bg-moss-700"
                      >
                        <ReceiptIndianRupee className="size-3" />
                        Settle & complete discharge
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelDischarge(patient.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-sand-300 bg-white px-3 py-1.5 text-[11px] font-medium text-ink-soft transition hover:bg-sand-50"
                      >
                        <Undo2 className="size-3" />
                        Undo pending discharge
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}

      {openRoom ? (
        <RoomDrawer
          room={openRoom}
          onClose={() => setOpenRoomId(null)}
          onOpenBilling={() => {
            setOpenRoomId(null);
            setTab("billing");
          }}
        />
      ) : null}
    </div>
  );
}
