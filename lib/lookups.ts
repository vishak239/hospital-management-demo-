import type { DemoData, MenuItem, Patient, Room, Therapy } from "./types";

export interface Lookups {
  patientById: Map<string, Patient>;
  therapyById: Map<string, Therapy>;
  roomById: Map<string, Room>;
  menuById: Map<string, MenuItem>;
}

export function buildLookups(data: DemoData): Lookups {
  return {
    patientById: new Map(data.patients.map((patient) => [patient.id, patient])),
    therapyById: new Map(data.therapies.map((therapy) => [therapy.id, therapy])),
    roomById: new Map(data.rooms.map((room) => [room.id, room])),
    menuById: new Map(data.menuItems.map((item) => [item.id, item])),
  };
}
