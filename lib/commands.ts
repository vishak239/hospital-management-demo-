import type { MealWindow } from "./types";

export const MEAL_WINDOWS: MealWindow[] = ["morning", "afternoon", "evening"];

export const MEAL_WINDOW_TIME: Record<MealWindow, string> = {
  morning: "07:30",
  afternoon: "13:00",
  evening: "18:30",
};

export const MEAL_WINDOW_SLOT: Record<MealWindow, string> = {
  morning: "slot-09",
  afternoon: "slot-14",
  evening: "slot-17",
};

export interface AdmitAction {
  type: "admit_patient";
  patientName: string;
  roomNumber: string;
  days: number;
  condition: string;
  diets: Array<{ meal: MealWindow; label: string }>;
  therapies: Array<{ name: string; window: MealWindow }>;
}

export interface UpdateDietAction {
  type: "update_diet";
  roomNumber: string;
  meal: MealWindow;
  label: string;
}

export interface CancelDietAction {
  type: "cancel_diet";
  roomNumber: string;
  meal?: MealWindow;
}

export interface ScheduleTherapyAction {
  type: "schedule_therapy";
  roomNumber: string;
  therapyName: string;
  window: MealWindow;
  time?: string;
}

export interface CancelTherapyAction {
  type: "cancel_therapy";
  roomNumber: string;
  therapyName?: string;
  window?: MealWindow;
}

export interface DischargeAction {
  type: "discharge_patient";
  roomNumber: string;
}

export type CommandAction =
  | AdmitAction
  | UpdateDietAction
  | CancelDietAction
  | ScheduleTherapyAction
  | CancelTherapyAction
  | DischargeAction;

export type CommandSource = "gemini" | "fallback" | "local";

export interface CommandContext {
  rooms: Array<{ number: string; name: string }>;
  therapies: string[];
  today: string;
}

export interface ParseResult {
  actions: CommandAction[];
  summary: string;
  warnings: string[];
}

export interface ParsedCommand extends ParseResult {
  source: CommandSource;
}

const WINDOW_LABEL: Record<MealWindow, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

export function isMealWindow(value: unknown): value is MealWindow {
  return typeof value === "string" && MEAL_WINDOWS.includes(value as MealWindow);
}

export function describeAction(action: CommandAction): {
  title: string;
  details: string[];
} {
  switch (action.type) {
    case "admit_patient":
      return {
        title: `Admit ${action.patientName} to Room ${action.roomNumber}`,
        details: [
          `${action.days} day${action.days === 1 ? "" : "s"} · ${action.condition || "condition not stated"}`,
          ...action.diets.map(
            (diet) => `${WINDOW_LABEL[diet.meal]} diet — ${diet.label} (${MEAL_WINDOW_TIME[diet.meal]})`,
          ),
          ...action.therapies.map(
            (therapy) => `${WINDOW_LABEL[therapy.window]} therapy — ${therapy.name}`,
          ),
        ],
      };
    case "update_diet":
      return {
        title: `Update ${WINDOW_LABEL[action.meal].toLowerCase()} diet in Room ${action.roomNumber}`,
        details: [`New item — ${action.label} (${MEAL_WINDOW_TIME[action.meal]})`],
      };
    case "cancel_diet":
      return {
        title: `Cancel ${action.meal ? `${WINDOW_LABEL[action.meal].toLowerCase()} ` : ""}diet in Room ${action.roomNumber}`,
        details: [action.meal ? `Window — ${action.meal}` : "All meal windows"],
      };
    case "schedule_therapy":
      return {
        title: `Schedule ${action.therapyName} for Room ${action.roomNumber}`,
        details: [
          action.time
            ? `${action.time} · ${WINDOW_LABEL[action.window].toLowerCase()} window`
            : `${WINDOW_LABEL[action.window]} window`,
        ],
      };
    case "cancel_therapy":
      return {
        title: `Cancel ${action.therapyName ?? "therapies"} for Room ${action.roomNumber}`,
        details: [action.window ? `${WINDOW_LABEL[action.window]} window` : "All windows today"],
      };
    case "discharge_patient":
      return {
        title: `Discharge Room ${action.roomNumber}`,
        details: ["Frees the bed, cancels diets and scheduled therapies"],
      };
  }
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asDays(value: unknown): number | undefined {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return undefined;
  return Math.min(30, Math.max(1, Math.round(numeric)));
}

function asWindow(value: unknown): MealWindow | undefined {
  return isMealWindow(value) ? value : undefined;
}

/** Coerces whatever the model returns into safe, typed actions. */
export function normalizeActions(input: unknown): CommandAction[] {
  if (!Array.isArray(input)) return [];
  const actions: CommandAction[] = [];

  for (const raw of input) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const roomNumber = asString(item.roomNumber)?.replace(/[^\d]/g, "");
    if (!roomNumber) continue;

    switch (item.type) {
      case "admit_patient": {
        const patientName = asString(item.patientName);
        if (!patientName) continue;
        const diets = Array.isArray(item.diets)
          ? item.diets.flatMap((diet) => {
              if (!diet || typeof diet !== "object") return [];
              const entry = diet as Record<string, unknown>;
              const meal = asWindow(entry.meal);
              const label = asString(entry.label);
              return meal && label ? [{ meal, label }] : [];
            })
          : [];
        const therapies = Array.isArray(item.therapies)
          ? item.therapies.flatMap((therapy) => {
              if (!therapy || typeof therapy !== "object") return [];
              const entry = therapy as Record<string, unknown>;
              const name = asString(entry.name);
              return name ? [{ name, window: asWindow(entry.window) ?? "morning" }] : [];
            })
          : [];
        actions.push({
          type: "admit_patient",
          patientName,
          roomNumber,
          days: asDays(item.days) ?? 5,
          condition: asString(item.condition) ?? "General wellness",
          diets,
          therapies,
        });
        break;
      }
      case "update_diet": {
        const meal = asWindow(item.meal);
        const label = asString(item.label);
        if (!meal || !label) continue;
        actions.push({ type: "update_diet", roomNumber, meal, label });
        break;
      }
      case "cancel_diet":
        actions.push({ type: "cancel_diet", roomNumber, meal: asWindow(item.meal) });
        break;
      case "schedule_therapy": {
        const therapyName = asString(item.therapyName);
        if (!therapyName) continue;
        const time = asString(item.time);
        actions.push({
          type: "schedule_therapy",
          roomNumber,
          therapyName,
          window: asWindow(item.window) ?? "morning",
          time: time && /^\d{1,2}:\d{2}$/.test(time) ? time : undefined,
        });
        break;
      }
      case "cancel_therapy":
        actions.push({
          type: "cancel_therapy",
          roomNumber,
          therapyName: asString(item.therapyName),
          window: asWindow(item.window),
        });
        break;
      case "discharge_patient":
        actions.push({ type: "discharge_patient", roomNumber });
        break;
      default:
        break;
    }
  }

  return actions;
}

export function summarizeActions(actions: CommandAction[]): string {
  if (actions.length === 0) return "No changes recognised.";
  return actions.map((action) => describeAction(action).title).join(" · ");
}
