import type { MealWindow } from "./types";

export const DAY_START_HOUR = 8;
export const DAY_END_HOUR = 19;

export interface TimeSlot {
  id: string;
  label: string;
  startHour: number;
}

function hourLabel(hour: number) {
  return `${String(hour).padStart(2, "0")}:00`;
}

export const TIME_SLOTS: TimeSlot[] = Array.from(
  { length: DAY_END_HOUR - DAY_START_HOUR },
  (_, index) => {
    const startHour = DAY_START_HOUR + index;
    return {
      id: `slot-${String(startHour).padStart(2, "0")}`,
      label: `${hourLabel(startHour)}–${hourLabel(startHour + 1)}`,
      startHour,
    };
  },
);

export function slotForHour(hour: number): TimeSlot {
  const clamped = Math.min(Math.max(hour, DAY_START_HOUR), DAY_END_HOUR - 1);
  return TIME_SLOTS[clamped - DAY_START_HOUR];
}

export function slotLabel(slotId: string): string {
  return TIME_SLOTS.find((slot) => slot.id === slotId)?.label ?? "—";
}

/** "10:30" → the 10:00–11:00 slot; returns undefined outside clinic hours. */
export function slotForTimeLabel(time: string): TimeSlot | undefined {
  const match = time.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return undefined;
  const hour = Number(match[1]);
  if (!Number.isFinite(hour) || hour < DAY_START_HOUR || hour >= DAY_END_HOUR) return undefined;
  return slotForHour(hour);
}

export function slotStartLabel(slotId: string): string {
  const slot = TIME_SLOTS.find((entry) => entry.id === slotId);
  return slot ? `${String(slot.startHour).padStart(2, "0")}:00` : "—";
}

export function windowForHour(hour: number): MealWindow {
  if (hour < 12) return "morning";
  if (hour < 16) return "afternoon";
  return "evening";
}
