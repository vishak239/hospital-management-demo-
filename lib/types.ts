export type RoleId =
  | "admin"
  | "doctor"
  | "therapist"
  | "reception"
  | "kitchen"
  | "patient";

export type RoomKind = "consultation" | "therapy" | "ward";

export type RoomStatus = "available" | "occupied" | "maintenance";

export interface Room {
  id: string;
  name: string;
  kind: RoomKind;
  floor: number;
  capacity: number;
  status: RoomStatus;
  patientIds: string[];
}

export type PatientStatus = "inpatient" | "outpatient" | "discharged";

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: "female" | "male" | "other";
  phone: string;
  primaryConcern: string;
  doctorId: string;
  roomId: string | null;
  status: PatientStatus;
  admittedOn: string;
  therapyIds: string[];
}

export interface Therapy {
  id: string;
  name: string;
  sanskritName: string;
  durationMin: number;
  price: number;
  roomKind: RoomKind;
  description: string;
}

export type MealSlot = "breakfast" | "lunch" | "dinner" | "drink";

export type Dosha = "vata" | "pitta" | "kapha" | "tridoshic";

export interface MenuItem {
  id: string;
  name: string;
  meal: MealSlot;
  calories: number;
  dosha: Dosha;
  tags: string[];
  description: string;
}

export interface Booking {
  id: string;
  patientId: string;
  therapyId: string;
  roomId: string;
  slotId: string;
  therapist: string;
  status: "scheduled" | "completed" | "cancelled";
}

export interface DemoData {
  rooms: Room[];
  patients: Patient[];
  therapies: Therapy[];
  menuItems: MenuItem[];
  bookings: Booking[];
  version: number;
}
