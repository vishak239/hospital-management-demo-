import { dayOfStay } from "./clinical";
import type { DemoData, Patient } from "./types";
import { inr } from "./utils";

export const DIET_ITEM_CHARGE = 250;

export interface BillLine {
  label: string;
  detail: string;
  amount: number;
}

export interface Bill {
  lines: BillLine[];
  total: number;
  days: number;
}

export function buildBill(data: DemoData, patient: Patient, today: string): Bill {
  const room = data.rooms.find((candidate) => candidate.id === patient.roomId);
  const stay = dayOfStay(patient, today);
  const lines: BillLine[] = [];

  if (room) {
    lines.push({
      label: `Room ${room.number} · ${room.name}`,
      detail: `${stay.day} day${stay.day === 1 ? "" : "s"} × ${inr(room.tariff)}`,
      amount: room.tariff * stay.day,
    });
  }

  const sessions = new Map<string, number>();
  for (const booking of data.bookings) {
    if (booking.patientId !== patient.id || booking.status === "cancelled") continue;
    sessions.set(booking.therapyId, (sessions.get(booking.therapyId) ?? 0) + 1);
  }
  for (const [therapyId, count] of sessions) {
    const therapy = data.therapies.find((candidate) => candidate.id === therapyId);
    if (!therapy) continue;
    lines.push({
      label: therapy.name,
      detail: `${count} session${count === 1 ? "" : "s"} × ${inr(therapy.price)}`,
      amount: count * therapy.price,
    });
  }

  const diets = data.diets.filter(
    (diet) => diet.patientId === patient.id && diet.status !== "cancelled",
  );
  if (diets.length > 0) {
    lines.push({
      label: "Sattvic diet",
      detail: `${diets.length} meal item${diets.length === 1 ? "" : "s"} × ${inr(
        DIET_ITEM_CHARGE,
      )}`,
      amount: diets.length * DIET_ITEM_CHARGE,
    });
  }

  return {
    lines,
    total: lines.reduce((sum, line) => sum + line.amount, 0),
    days: stay.day,
  };
}
