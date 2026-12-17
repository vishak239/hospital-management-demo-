"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  DoorOpen,
  LogOut,
  ReceiptIndianRupee,
  Sparkles,
  Undo2,
  UserPlus,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge } from "@/components/ui/kit";
import { buildBill } from "@/lib/billing";
import { dayOfStay, formatBp, formatSugar, formatWeight, isAllergyRecorded } from "@/lib/clinical";
import {
  occupantsOf,
  ROOM_CATEGORY_LABEL,
  roomDisplayStatus,
  vacantWards,
} from "@/lib/occupancy";
import { slotStartLabel } from "@/lib/slots";
import type { Patient, Room } from "@/lib/types";
import { cn, formatDate, inr } from "@/lib/utils";

const fieldClass =
  "w-full rounded-lg border border-sand-300 bg-white px-2.5 py-1.5 text-xs text-ink outline-none transition focus:border-moss-400 focus:ring-2 focus:ring-moss-100";

export function RoomDrawer({
  room,
  onClose,
  onOpenBilling,
}: {
  room: Room;
  onClose: () => void;
  onOpenBilling: (patientId: string) => void;
}) {
  const {
    data,
    assignPatientToRoom,
    transferPatient,
    requestDischarge,
    cancelDischarge,
    completeDischarge,
    dispatchCommand,
  } = useDemoData();

  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [admit, setAdmit] = useState({ name: "", condition: "", days: "5" });

  const today = new Date().toISOString().slice(0, 10);
  const occupants = occupantsOf(room, data.patients);
  const status = roomDisplayStatus(room, data.patients);
  const queue = data.patients.filter((patient) => patient.status === "pre_consult");
  const freeRooms = vacantWards(data).filter((candidate) => candidate.id !== room.id);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function handleAssign(patient: Patient) {
    const result = assignPatientToRoom(patient.id, room.id);
    setFeedback(
      result.ok
        ? { ok: true, message: `${patient.name} assigned to Room ${room.number}.` }
        : { ok: false, message: result.error ?? "Could not assign the patient." },
    );
  }

  function handleTransfer(patient: Patient) {
    const target = targets[patient.id];
    if (!target) {
      setFeedback({ ok: false, message: "Pick a room to move the patient into." });
      return;
    }
    const result = transferPatient(patient.id, target);
    const targetRoom = data.rooms.find((candidate) => candidate.id === target);
    setFeedback(
      result.ok
        ? {
            ok: true,
            message: `${patient.name} moved from Room ${room.number} to Room ${targetRoom?.number}.`,
          }
        : { ok: false, message: result.error ?? "Could not move the patient." },
    );
  }

  function handleQuickAdmit(event: React.FormEvent) {
    event.preventDefault();
    if (!admit.name.trim() || !admit.condition.trim()) {
      setFeedback({ ok: false, message: "Name and condition are required." });
      return;
    }

    const result = dispatchCommand(
      [
        {
          type: "admit_patient",
          patientName: admit.name.trim(),
          roomNumber: room.number,
          days: Number(admit.days) || 5,
          condition: admit.condition.trim(),
          diets: [],
          therapies: [],
        },
      ],
      today,
    );

    setFeedback(
      result.errors.length > 0
        ? { ok: false, message: result.errors[0] }
        : { ok: true, message: result.summaries[0] ?? "Patient admitted." },
    );
    setAdmit({ name: "", condition: "", days: "5" });
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close room panel"
        onClick={onClose}
        className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Room ${room.number}`}
        className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-2xl"
      >
        <header className="sticky top-0 z-10 border-b border-sand-200/80 bg-white/95 px-5 py-4 backdrop-blur">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-ink-soft/60">
                {room.category ? ROOM_CATEGORY_LABEL[room.category] : "Room"} · Floor {room.floor}
              </p>
              <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
                Room {room.number}
              </h2>
              <p className="text-[11px] text-ink-soft/70">
                {room.name} · {occupants.length}/{room.capacity} beds · ₹
                {room.tariff.toLocaleString("en-IN")}/day
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-sand-100"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-medium ring-1",
                status === "vacant" && "bg-moss-100 text-moss-700 ring-moss-200",
                status === "occupied" && "bg-clay-100 text-clay-600 ring-clay-400/50",
                status === "discharge_pending" && "bg-amber-100 text-amber-700 ring-amber-300",
              )}
            >
              {status === "vacant"
                ? "Vacant"
                : status === "occupied"
                  ? "Occupied"
                  : "Discharge pending"}
            </span>
            {room.status === "maintenance" ? <Badge tone="sand">Maintenance</Badge> : null}
          </div>
        </header>

        {feedback ? (
          <p
            role="status"
            className={cn(
              "mx-5 mt-4 rounded-lg px-3 py-2 text-[11px]",
              feedback.ok
                ? "bg-moss-50 text-moss-700 ring-1 ring-moss-200"
                : "bg-clay-100 text-clay-600 ring-1 ring-clay-400/40",
            )}
          >
            {feedback.message}
          </p>
        ) : null}

        <div className="flex-1 space-y-5 px-5 py-4">
          {occupants.length === 0 ? (
            <>
              <section>
                <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-moss-700">
                  <UserPlus className="size-3.5" />
                  Assign from the queue
                </h3>
                {queue.length === 0 ? (
                  <p className="mt-2 rounded-lg border border-dashed border-sand-300 px-3 py-3 text-[11px] text-ink-soft/65">
                    Nobody is waiting at reception. Check someone in from the Nurse tab first.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {queue.map((patient) => (
                      <li
                        key={patient.id}
                        className="rounded-xl border border-sand-200 bg-sand-50/60 px-3 py-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-medium text-ink">
                              {patient.name}
                              <span className="ml-1 font-normal text-ink-soft/65">
                                {patient.age} yrs
                              </span>
                            </p>
                            <p className="text-[10px] text-ink-soft/70">{patient.primaryConcern}</p>
                            <p className="mt-0.5 text-[10px] text-ink-soft/60">
                              BP {formatBp(patient.currentVitals.bp)} · Sugar{" "}
                              {formatSugar(patient.currentVitals.sugar)} ·{" "}
                              {formatWeight(patient.currentVitals.weight)} kg
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAssign(patient)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-moss-800 px-2.5 py-1.5 text-[11px] font-medium text-moss-50 transition hover:bg-moss-700"
                          >
                            Assign
                            <ArrowRight className="size-3" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="border-t border-sand-200/70 pt-4">
                <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-moss-700">
                  <BedDouble className="size-3.5" />
                  Or admit a new patient
                </h3>
                <form onSubmit={handleQuickAdmit} className="mt-2 grid gap-2 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink-soft/60">
                      Name
                    </span>
                    <input
                      value={admit.name}
                      onChange={(event) => setAdmit({ ...admit, name: event.target.value })}
                      placeholder="Arjun Nair"
                      className={fieldClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink-soft/60">
                      Days
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={admit.days}
                      onChange={(event) => setAdmit({ ...admit, days: event.target.value })}
                      className={fieldClass}
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink-soft/60">
                      Condition
                    </span>
                    <input
                      value={admit.condition}
                      onChange={(event) => setAdmit({ ...admit, condition: event.target.value })}
                      placeholder="Sciatica"
                      className={fieldClass}
                    />
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-moss-800 px-3 py-2 text-xs font-medium text-moss-50 transition hover:bg-moss-700 sm:col-span-2"
                  >
                    <DoorOpen className="size-3.5" />
                    Admit to Room {room.number}
                  </button>
                </form>
                <p className="mt-2 text-[10px] leading-relaxed text-ink-soft/55">
                  Tip: the command bar also understands “Admit {admit.name || "Arjun"} in Room{" "}
                  {room.number} for 5 days for insomnia”.
                </p>
              </section>
            </>
          ) : (
            occupants.map((patient) => {
              const stay = dayOfStay(patient, today);
              const bill = buildBill(data, patient, today);
              const diets = data.diets.filter(
                (diet) => diet.patientId === patient.id && diet.status === "active",
              );
              const bookings = data.bookings.filter(
                (booking) => booking.patientId === patient.id && booking.status !== "cancelled",
              );

              return (
                <section
                  key={patient.id}
                  className="rounded-xl border border-sand-200 bg-sand-50/40 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-ink">{patient.name}</p>
                      <p className="text-[10px] uppercase tracking-[0.12em] text-ink-soft/60">
                        Day {stay.day}
                        {stay.total ? ` of ${stay.total}` : ""} · admitted{" "}
                        {formatDate(patient.admittedOn)}
                      </p>
                      <p className="mt-1 text-[11px] text-ink-soft/80">{patient.primaryConcern}</p>
                    </div>
                    {patient.dischargePending ? (
                      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-amber-300">
                        Checkout
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-1.5 text-[10px] text-ink-soft/70">
                    BP {formatBp(patient.currentVitals.bp)} · Sugar{" "}
                    {formatSugar(patient.currentVitals.sugar)} ·{" "}
                    {formatWeight(patient.currentVitals.weight)} kg
                  </p>
                  {isAllergyRecorded(patient.allergies) ? (
                    <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-clay-100 px-1.5 py-0.5 text-[10px] text-clay-600">
                      <AlertTriangle className="size-2.5" />
                      {patient.allergies}
                    </p>
                  ) : null}

                  <div className="mt-2.5 grid gap-1.5">
                    {diets.length > 0 ? (
                      <p className="flex items-start gap-1.5 text-[10px] leading-snug text-ink-soft/75">
                        <UtensilsCrossed className="mt-0.5 size-2.5 shrink-0" />
                        {diets.map((diet) => `${diet.time} ${diet.label}`).join(" · ")}
                      </p>
                    ) : null}
                    {bookings.length > 0 ? (
                      <p className="flex items-start gap-1.5 text-[10px] leading-snug text-ink-soft/75">
                        <Sparkles className="mt-0.5 size-2.5 shrink-0" />
                        {bookings
                          .map((booking) => {
                            const therapy = data.therapies.find(
                              (item) => item.id === booking.therapyId,
                            );
                            return `${therapy?.name ?? "Therapy"} ${
                              booking.time ?? slotStartLabel(booking.slotId)
                            }`;
                          })
                          .join(" · ")}
                      </p>
                    ) : null}
                  </div>

                  {patient.dischargePending ? (
                    <div className="mt-3 rounded-lg bg-amber-50 p-2.5 ring-1 ring-amber-200">
                      <p className="text-[11px] font-medium text-amber-800">
                        Discharge pending — {inr(bill.total)} prepared for billing
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenBilling(patient.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-[11px] font-medium text-white transition hover:bg-amber-700"
                        >
                          <ReceiptIndianRupee className="size-3" />
                          Open billing
                        </button>
                        <button
                          type="button"
                          onClick={() => cancelDischarge(patient.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-amber-700 transition hover:bg-amber-50"
                        >
                          <Undo2 className="size-3" />
                          Undo
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2">
                      <div>
                        <span className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink-soft/60">
                          Transfer to
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {freeRooms.map((candidate) => (
                            <button
                              key={candidate.id}
                              type="button"
                              title={candidate.name}
                              onClick={() =>
                                setTargets({ ...targets, [patient.id]: candidate.id })
                              }
                              className={cn(
                                "rounded-lg border px-2 py-1 text-[11px] transition",
                                targets[patient.id] === candidate.id
                                  ? "border-moss-500 bg-moss-50 font-medium text-moss-800"
                                  : "border-sand-300 bg-white text-ink-soft hover:border-moss-300",
                              )}
                            >
                              {candidate.number}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => handleTransfer(patient)}
                            disabled={!targets[patient.id]}
                            className="inline-flex items-center gap-1 rounded-lg border border-moss-300 bg-white px-2.5 py-1 text-[11px] font-medium text-moss-700 transition hover:bg-moss-50 disabled:cursor-not-allowed disabled:border-sand-300 disabled:text-ink-soft/40"
                          >
                            <ArrowRight className="size-3" />
                            Move
                          </button>
                        </div>
                        {targets[patient.id] ? (
                          <p className="mt-1 text-[10px] text-ink-soft/60">
                            →{" "}
                            {freeRooms.find((candidate) => candidate.id === targets[patient.id])
                              ?.name}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => requestDischarge(patient.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-clay-500 px-2.5 py-1.5 text-[11px] font-medium text-white transition hover:bg-clay-600"
                        >
                          <LogOut className="size-3" />
                          Initiate discharge
                        </button>
                        <button
                          type="button"
                          onClick={() => completeDischarge(patient.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-sand-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-ink-soft transition hover:bg-sand-50"
                        >
                          Check out now
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>

        <footer className="border-t border-sand-200/70 px-5 py-3 text-[10px] text-ink-soft/55">
          Transfers and discharges update the grid, kitchen and therapy boards instantly.
        </footer>
      </aside>
    </div>
  );
}
