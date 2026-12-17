import { MEAL_WINDOW_SLOT, MEAL_WINDOW_TIME, type CommandAction } from "./commands";
import { caretakerFor } from "./kitchen";
import { slotForTimeLabel, TIME_SLOTS } from "./slots";
import type { DemoData, DietItem, MealWindow, Patient, Room, Therapy } from "./types";

export interface DispatchOutcome {
  data: DemoData;
  summaries: string[];
  errors: string[];
}

const WINDOW_HOURS: Record<MealWindow, [number, number]> = {
  morning: [8, 12],
  afternoon: [12, 16],
  evening: [16, 19],
};

function cloneData(data: DemoData): DemoData {
  return JSON.parse(JSON.stringify(data)) as DemoData;
}

function findRoom(data: DemoData, number: string): Room | undefined {
  return data.rooms.find((room) => room.number === number);
}

function patientInRoom(data: DemoData, room: Room): Patient | undefined {
  return data.patients.find(
    (patient) => patient.roomId === room.id && patient.status === "inpatient",
  );
}

function matchTherapy(data: DemoData, name: string): Therapy | undefined {
  const needle = name.toLowerCase().trim();
  return (
    data.therapies.find((therapy) => therapy.name.toLowerCase() === needle) ??
    data.therapies.find((therapy) => therapy.name.toLowerCase().includes(needle)) ??
    data.therapies.find((therapy) => needle.includes(therapy.name.toLowerCase()))
  );
}

function pickTherapyRoom(data: DemoData, therapy: Therapy, slotId: string): Room | undefined {
  const candidates = data.rooms.filter(
    (room) => room.kind === "therapy" && room.status !== "maintenance",
  );
  const named = candidates.find((room) =>
    room.name.toLowerCase().includes(therapy.name.split(" ")[0].toLowerCase()),
  );
  const free = candidates.find(
    (room) =>
      !data.bookings.some(
        (booking) =>
          booking.roomId === room.id && booking.slotId === slotId && booking.status !== "cancelled",
      ),
  );
  return named ?? free ?? candidates[0];
}

function slotMatchesWindow(slotId: string, window: MealWindow): boolean {
  const slot = TIME_SLOTS.find((entry) => entry.id === slotId);
  if (!slot) return false;
  const [start, end] = WINDOW_HOURS[window];
  return slot.startHour >= start && slot.startHour < end;
}

function syncRooms(data: DemoData) {
  data.rooms = data.rooms.map((room) => {
    if (room.status === "maintenance") return room;
    const occupants = data.patients
      .filter((patient) => patient.roomId === room.id && patient.status === "inpatient")
      .map((patient) => patient.id);
    return {
      ...room,
      patientIds: occupants,
      status: occupants.length > 0 ? "occupied" : "available",
    };
  });
}

function nextId(prefix: string, data: DemoData): string {
  const stamp = Date.now().toString(36);
  let index = 1;
  while (
    data.patients.some((item) => item.id === `${prefix}-${stamp}-${index}`) ||
    data.diets.some((item) => item.id === `${prefix}-${stamp}-${index}`) ||
    data.bookings.some((item) => item.id === `${prefix}-${stamp}-${index}`)
  ) {
    index += 1;
  }
  return `${prefix}-${stamp}-${index}`;
}

export function applyCommandActions(
  data: DemoData,
  actions: CommandAction[],
  today: string,
): DispatchOutcome {
  const draft = cloneData(data);
  const summaries: string[] = [];
  const errors: string[] = [];

  for (const action of actions) {
    const room = findRoom(draft, action.roomNumber);

    if (!room) {
      errors.push(`Room ${action.roomNumber} was not found on the floor map.`);
      continue;
    }

    switch (action.type) {
      case "admit_patient": {
        const occupants = draft.patients.filter(
          (patient) => patient.roomId === room.id && patient.status === "inpatient",
        );
        if (occupants.length >= room.capacity) {
          errors.push(
            `Room ${room.number} is full (${occupants.length}/${room.capacity} beds).`,
          );
          continue;
        }

        // A patient already checked in at the nurse desk is admitted in place, keeping
        // the vitals and allergies captured during intake.
        const needle = action.patientName.toLowerCase();
        const queued = draft.patients.find((patient) => {
          if (patient.status !== "pre_consult") return false;
          const name = patient.name.toLowerCase();
          return name === needle || name.startsWith(`${needle} `) || name.split(" ")[0] === needle;
        });

        const patientId = queued?.id ?? nextId("pat", draft);
        const therapyIds: string[] = queued?.therapyIds ?? [];

        if (queued) {
          queued.roomId = room.id;
          queued.status = "inpatient";
          queued.admittedOn = today;
          queued.plannedDays = action.days;
          queued.primaryConcern = action.condition || queued.primaryConcern;
          queued.queueStage = undefined;
          queued.checkedInAt = undefined;
        } else {
          const vitals = { bp: "—", sugar: 0, weight: 0, recordedAt: today };
          const patient: Patient = {
            id: patientId,
            name: action.patientName,
            age: 40,
            gender: "other",
            phone: "—",
            primaryConcern: action.condition,
            doctorId: "doc-meera",
            roomId: room.id,
            status: "inpatient",
            admittedOn: today,
            plannedDays: action.days,
            therapyIds,
            allergies: "Not recorded",
            admissionVitals: { ...vitals },
            currentVitals: { ...vitals },
          };
          draft.patients.push(patient);
        }

        for (const diet of action.diets) {
          draft.diets.push({
            id: nextId("diet", draft),
            patientId,
            meal: diet.meal,
            label: diet.label,
            time: MEAL_WINDOW_TIME[diet.meal],
            status: "active",
            caretaker: caretakerFor(patientId),
          });
        }

        for (const entry of action.therapies) {
          const therapy = matchTherapy(draft, entry.name);
          if (!therapy) {
            errors.push(`Therapy “${entry.name}” is not in the catalogue.`);
            continue;
          }
          const slotId = MEAL_WINDOW_SLOT[entry.window];
          const therapyRoom = pickTherapyRoom(draft, therapy, slotId);
          if (!therapyRoom) {
            errors.push(`No therapy room is free for ${therapy.name}.`);
            continue;
          }
          draft.bookings.push({
            id: nextId("bk", draft),
            patientId,
            therapyId: therapy.id,
            roomId: therapyRoom.id,
            slotId,
            therapist: "AI dispatch",
            status: "scheduled",
          });
          if (!therapyIds.includes(therapy.id)) therapyIds.push(therapy.id);
        }

        summaries.push(
          `Admitted ${action.patientName} to Room ${room.number} for ${action.days} day${
            action.days === 1 ? "" : "s"
          } (${action.condition}).`,
        );
        break;
      }

      case "update_diet": {
        const patient = patientInRoom(draft, room);
        if (!patient) {
          errors.push(`Room ${room.number} has no admitted patient to update.`);
          continue;
        }
        const existing = draft.diets.find(
          (diet) =>
            diet.patientId === patient.id && diet.meal === action.meal && diet.status === "active",
        );
        if (existing) {
          existing.label = action.label;
        } else {
          draft.diets.push({
            id: nextId("diet", draft),
            patientId: patient.id,
            meal: action.meal,
            label: action.label,
            time: MEAL_WINDOW_TIME[action.meal],
            status: "active",
            caretaker: caretakerFor(patient.id),
          });
        }
        summaries.push(`Room ${room.number} ${action.meal} diet set to ${action.label}.`);
        break;
      }

      case "cancel_diet": {
        const patient = patientInRoom(draft, room);
        if (!patient) {
          errors.push(`Room ${room.number} has no admitted patient.`);
          continue;
        }
        const targets = draft.diets.filter(
          (diet) =>
            diet.patientId === patient.id &&
            diet.status === "active" &&
            (!action.meal || diet.meal === action.meal),
        );
        if (targets.length === 0) {
          errors.push(`No active ${action.meal ?? ""} diet found for Room ${room.number}.`.replace("  ", " "));
          continue;
        }
        targets.forEach((diet) => {
          diet.status = "cancelled";
        });
        summaries.push(
          `Cancelled ${targets.length} diet item${targets.length === 1 ? "" : "s"} in Room ${room.number}.`,
        );
        break;
      }

      case "schedule_therapy": {
        const patient = patientInRoom(draft, room);
        if (!patient) {
          errors.push(`Room ${room.number} has no admitted patient.`);
          continue;
        }
        const therapy = matchTherapy(draft, action.therapyName);
        if (!therapy) {
          errors.push(`Therapy “${action.therapyName}” is not in the catalogue.`);
          continue;
        }
        const slot = action.time ? slotForTimeLabel(action.time) : undefined;
        if (action.time && !slot) {
          errors.push(`${action.time} is outside clinic hours (08:00–19:00).`);
          continue;
        }
        const slotId = slot?.id ?? MEAL_WINDOW_SLOT[action.window];
        const therapyRoom = pickTherapyRoom(draft, therapy, slotId);
        if (!therapyRoom) {
          errors.push(`No therapy room is free for ${therapy.name}.`);
          continue;
        }
        draft.bookings.push({
          id: nextId("bk", draft),
          patientId: patient.id,
          therapyId: therapy.id,
          roomId: therapyRoom.id,
          slotId,
          time: action.time,
          therapist: "AI dispatch",
          status: "scheduled",
        });
        if (!patient.therapyIds.includes(therapy.id)) patient.therapyIds.push(therapy.id);
        summaries.push(
          `Scheduled ${therapy.name} for Room ${room.number} at ${
            action.time ?? `${action.window} window`
          }.`,
        );
        break;
      }

      case "cancel_therapy": {
        const patient = patientInRoom(draft, room);
        if (!patient) {
          errors.push(`Room ${room.number} has no admitted patient.`);
          continue;
        }
        const targets = draft.bookings.filter((booking) => {
          if (booking.patientId !== patient.id || booking.status !== "scheduled") return false;
          if (action.window && !slotMatchesWindow(booking.slotId, action.window)) return false;
          if (!action.therapyName) return true;
          const therapy = draft.therapies.find((item) => item.id === booking.therapyId);
          return Boolean(therapy && action.therapyName && therapy.name.toLowerCase() === action.therapyName.toLowerCase());
        });

        if (targets.length === 0) {
          errors.push(
            `No scheduled ${action.therapyName ?? "therapy"} found for Room ${room.number}${
              action.window ? ` in the ${action.window}` : ""
            }.`,
          );
          continue;
        }

        targets.forEach((booking) => {
          booking.status = "cancelled";
        });
        summaries.push(
          `Cancelled ${targets.length} ${action.therapyName ?? "therapy"} booking${
            targets.length === 1 ? "" : "s"
          } for Room ${room.number}.`,
        );
        break;
      }

      case "discharge_patient": {
        const patient = patientInRoom(draft, room);
        if (!patient) {
          errors.push(`Room ${room.number} has no admitted patient.`);
          continue;
        }
        patient.status = "discharged";
        patient.roomId = null;
        patient.plannedDays = undefined;

        draft.diets = draft.diets.map((diet) =>
          diet.patientId === patient.id && diet.status === "active"
            ? { ...diet, status: "cancelled" }
            : diet,
        );
        draft.bookings = draft.bookings.map((booking) =>
          booking.patientId === patient.id && booking.status === "scheduled"
            ? { ...booking, status: "cancelled" }
            : booking,
        );

        summaries.push(`Discharged ${patient.name} from Room ${room.number}.`);
        break;
      }
    }
  }

  syncRooms(draft);
  return { data: draft, summaries, errors };
}

export function countActiveDiets(diets: DietItem[], patientId: string): number {
  return diets.filter((diet) => diet.patientId === patientId && diet.status === "active").length;
}
