import { dayOfStay } from "./clinical";
import type { DemoData, Patient, Room, RoomCategory, RoomStatus } from "./types";

export type RoomDisplayStatus = "vacant" | "occupied" | "discharge_pending";

export const ROOM_CATEGORY_ORDER: RoomCategory[] = ["general", "semi_private", "cottage"];

export const ROOM_CATEGORY_LABEL: Record<RoomCategory, string> = {
  general: "General Ward",
  semi_private: "Semi-Private",
  cottage: "AC Cottage",
};

export const ROOM_CATEGORY_BLURB: Record<RoomCategory, string> = {
  general: "Shared wards · 4 beds · ₹2,500 / day",
  semi_private: "Two-bed rooms · ₹4,500 / day",
  cottage: "Private cottages · ₹7,500 / day",
};

export function occupantsOf(room: Room, patients: Patient[]): Patient[] {
  return patients.filter(
    (patient) => patient.roomId === room.id && patient.status === "inpatient",
  );
}

export function roomDisplayStatus(room: Room, patients: Patient[]): RoomDisplayStatus {
  const occupants = occupantsOf(room, patients);
  if (occupants.some((patient) => patient.dischargePending)) return "discharge_pending";
  return occupants.length > 0 ? "occupied" : "vacant";
}

export function wardRooms(data: DemoData): Room[] {
  return data.rooms.filter((room) => room.kind === "ward");
}

export function roomsByCategory(data: DemoData, category: RoomCategory): Room[] {
  return wardRooms(data)
    .filter((room) => room.category === category)
    .sort((a, b) => a.number.localeCompare(b.number));
}

export function vacantWards(data: DemoData): Room[] {
  return wardRooms(data).filter(
    (room) => occupantsOf(room, data.patients).length < room.capacity,
  );
}

export function staysEndToday(patient: Patient, today: string): boolean {
  if (patient.status !== "inpatient" || !patient.plannedDays) return false;
  return dayOfStay(patient, today).day >= patient.plannedDays;
}

export interface OccupancySummary {
  totalBeds: number;
  occupied: number;
  vacant: number;
  expectedDischarges: number;
  pendingDischarges: number;
  endingToday: number;
}

export function occupancySummary(data: DemoData, today: string): OccupancySummary {
  const wards = wardRooms(data);
  const inpatients = data.patients.filter(
    (patient) => patient.status === "inpatient" && Boolean(patient.roomId),
  );
  const pendingDischarges = inpatients.filter((patient) => patient.dischargePending).length;
  const endingToday = inpatients.filter((patient) => staysEndToday(patient, today)).length;
  const expected = new Set(
    inpatients
      .filter((patient) => patient.dischargePending || staysEndToday(patient, today))
      .map((patient) => patient.id),
  );

  const totalBeds = wards.reduce((sum, room) => sum + room.capacity, 0);

  return {
    totalBeds,
    occupied: inpatients.length,
    vacant: Math.max(0, totalBeds - inpatients.length),
    expectedDischarges: expected.size,
    pendingDischarges,
    endingToday,
  };
}

/** Rooms mirror their occupants — keeps patientIds and available/occupied in step. */
export function withSyncedRooms(data: DemoData): DemoData {
  return {
    ...data,
    rooms: data.rooms.map((room) => {
      const patientIds = data.patients
        .filter((patient) => patient.roomId === room.id && patient.status === "inpatient")
        .map((patient) => patient.id);
      const status: RoomStatus =
        room.status === "maintenance"
          ? "maintenance"
          : patientIds.length > 0
            ? "occupied"
            : "available";
      return { ...room, patientIds, status };
    }),
  };
}
