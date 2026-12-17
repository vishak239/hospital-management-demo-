import { dayOfStay } from "./clinical";
import type { DemoData, Patient } from "./types";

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
      detail: `${stay.day} day${stay.day === 1 ? "" : "s"} × ₹${room.tariff.toLocaleString("en-IN")}`,
      amount: room.tariff * stay.day,
    });
  }

  const bookings = data.bookings.filter(
    (booking) => booking.patientId === patient.id && booking.status !== "cancelled",
  );
  if (bookings.length > 0) {
    const amount = bookings.reduce(
      (sum, booking) =>
        sum + (data.therapies.find((therapy) => therapy.id === booking.therapyId)?.price ?? 0),
      0,
    );
    lines.push({
      label: "Panchakarma therapies",
      detail: `${bookings.length} session${bookings.length === 1 ? "" : "s"}`,
      amount,
    });
  }

  const diets = data.diets.filter(
    (diet) => diet.patientId === patient.id && diet.status === "active",
  );
  if (diets.length > 0) {
    lines.push({
      label: "Sattvic diet",
      detail: `${diets.length} meal item${diets.length === 1 ? "" : "s"} × ₹${DIET_ITEM_CHARGE}`,
      amount: diets.length * DIET_ITEM_CHARGE,
    });
  }

  return {
    lines,
    total: lines.reduce((sum, line) => sum + line.amount, 0),
    days: stay.day,
  };
}
