import { MEAL_WINDOW_TIME } from "./commands";
import { TIME_SLOTS, windowForHour } from "./slots";
import type { DemoData, DietItem, MealWindow, Patient, Room } from "./types";

export const CARETAKERS = ["Lakshmi Amma", "Gowri Shankar", "Selvi Rani", "Kavitha M."];

export const PREP_SUMMARY_TIME = "05:30";
export const DUE_SOON_MINUTES = 30;

export type WindowFilter = MealWindow | "all";

export const WINDOW_FILTERS: Array<{ id: WindowFilter; label: string }> = [
  { id: "all", label: "All slots" },
  { id: "morning", label: `Morning ${MEAL_WINDOW_TIME.morning}` },
  { id: "afternoon", label: `Afternoon ${MEAL_WINDOW_TIME.afternoon}` },
  { id: "evening", label: `Evening ${MEAL_WINDOW_TIME.evening}` },
];

export type DeliveryState = "pending" | "delivered" | "late" | "cancelled";

export function caretakerFor(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 9973;
  }
  return CARETAKERS[hash % CARETAKERS.length];
}

export function minutesOfTime(time: string): number {
  const match = time.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function currentMinutes(date = new Date()): number {
  return date.getHours() * 60 + date.getMinutes();
}

export function windowForSlotId(slotId: string): MealWindow {
  const slot = TIME_SLOTS.find((entry) => entry.id === slotId);
  return windowForHour(slot?.startHour ?? 12);
}

/** `now` of -1 means the clock has not hydrated yet — nothing is flagged late. */
export function deliveryState(diet: DietItem, now: number): DeliveryState {
  if (diet.status === "cancelled") return "cancelled";
  if (diet.deliveredAt) return "delivered";
  return now >= 0 && minutesOfTime(diet.time) < now ? "late" : "pending";
}

export interface DietRow {
  diet: DietItem;
  patient?: Patient;
  room?: Room;
  state: DeliveryState;
  dueMinutes: number;
}

export function kitchenRows(data: DemoData, filter: WindowFilter, now: number): DietRow[] {
  const patientById = new Map(data.patients.map((patient) => [patient.id, patient]));
  const roomById = new Map(data.rooms.map((room) => [room.id, room]));

  return data.diets
    .filter((diet) => filter === "all" || diet.meal === filter)
    .map((diet) => {
      const patient = patientById.get(diet.patientId);
      return {
        diet,
        patient,
        room: patient?.roomId ? roomById.get(patient.roomId) : undefined,
        state: deliveryState(diet, now),
        dueMinutes: minutesOfTime(diet.time),
      };
    })
    .sort(
      (a, b) =>
        a.dueMinutes - b.dueMinutes ||
        (a.room?.number ?? "").localeCompare(b.room?.number ?? "") ||
        (a.patient?.name ?? "").localeCompare(b.patient?.name ?? ""),
    );
}

export interface PrepTotal {
  label: string;
  count: number;
  times: string[];
}

export function prepTotals(rows: DietRow[]): PrepTotal[] {
  const groups = new Map<string, PrepTotal>();
  for (const row of rows) {
    if (row.state === "cancelled") continue;
    const key = row.diet.label.toLowerCase();
    const entry = groups.get(key);
    if (!entry) {
      groups.set(key, { label: row.diet.label, count: 1, times: [row.diet.time] });
      continue;
    }
    entry.count += 1;
    if (!entry.times.includes(row.diet.time)) entry.times.push(row.diet.time);
  }
  return [...groups.values()].sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label),
  );
}

export interface KitchenSummary {
  plates: number;
  delivered: number;
  pending: number;
  late: number;
  cancelled: number;
  overdue: DietRow[];
  dueSoon: DietRow[];
  next: DietRow | null;
}

export function kitchenSummary(rows: DietRow[], now: number): KitchenSummary {
  const delivered = rows.filter((row) => row.state === "delivered").length;
  const cancelled = rows.filter((row) => row.state === "cancelled").length;
  const overdue = rows.filter((row) => row.state === "late");
  const upcoming = rows.filter((row) => row.state === "pending");
  const dueSoon =
    now < 0
      ? []
      : upcoming.filter((row) => row.dueMinutes - now <= DUE_SOON_MINUTES);
  const dueSoonIds = new Set(dueSoon.map((row) => row.diet.id));

  return {
    plates: rows.length - cancelled,
    delivered,
    pending: overdue.length + upcoming.length,
    late: overdue.length,
    cancelled,
    overdue,
    dueSoon,
    next: upcoming.find((row) => !dueSoonIds.has(row.diet.id)) ?? null,
  };
}

export function formatDeliveryStamp(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
