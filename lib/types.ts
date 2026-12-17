export type RoleId =
  | "admin"
  | "nurse"
  | "doctor"
  | "therapist"
  | "reception"
  | "kitchen"
  | "patient";

export type RoomKind = "consultation" | "therapy" | "ward";

export type RoomStatus = "available" | "occupied" | "maintenance";

export type RoomCategory = "general" | "semi_private" | "cottage";

export interface Room {
  id: string;
  number: string;
  name: string;
  kind: RoomKind;
  floor: number;
  capacity: number;
  status: RoomStatus;
  patientIds: string[];
  category?: RoomCategory;
  tariff: number;
}

export type PatientStatus = "pre_consult" | "inpatient" | "outpatient" | "discharged";

export type QueueStage = "waiting" | "with_doctor";

export interface Vitals {
  bp: string;
  sugar: number;
  weight: number;
  recordedAt: string;
}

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
  plannedDays?: number;
  therapyIds: string[];
  allergies: string;
  admissionVitals: Vitals;
  currentVitals: Vitals;
  queueStage?: QueueStage;
  checkedInAt?: string;
  dischargePending?: boolean;
  dischargeRequestedAt?: string;
  dischargedOn?: string;
  dischargedFromRoom?: string;
  settledAmount?: number;
}

export type MealWindow = "morning" | "afternoon" | "evening";

export type DietStatus = "active" | "cancelled";

export interface DietItem {
  id: string;
  patientId: string;
  meal: MealWindow;
  label: string;
  time: string;
  status: DietStatus;
  caretaker: string;
  deliveredAt?: string;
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
  time?: string;
  therapist: string;
  status: "scheduled" | "completed" | "cancelled";
  completedAt?: string;
}

export interface DemoData {
  rooms: Room[];
  patients: Patient[];
  therapies: Therapy[];
  menuItems: MenuItem[];
  bookings: Booking[];
  diets: DietItem[];
  version: number;
}
