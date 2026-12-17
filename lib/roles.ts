import {
  ChefHat,
  ClipboardList,
  ConciergeBell,
  LayoutDashboard,
  Sparkles,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { RoleId } from "./types";

export interface RoleConfig {
  id: RoleId;
  label: string;
  blurb: string;
  headline: string;
  icon: LucideIcon;
}

export const ROLES: RoleConfig[] = [
  {
    id: "admin",
    label: "Admin",
    blurb: "Occupancy, revenue & hospital pulse",
    headline: "Hospital overview",
    icon: LayoutDashboard,
  },
  {
    id: "nurse",
    label: "Nurse",
    blurb: "Intake, diets & handover",
    headline: "Nurse intake",
    icon: ClipboardList,
  },
  {
    id: "doctor",
    label: "Doctor",
    blurb: "Consultations and care plans",
    headline: "Consultation desk",
    icon: Stethoscope,
  },
  {
    id: "therapist",
    label: "Therapist",
    blurb: "Panchakarma therapy schedule",
    headline: "Therapy floor",
    icon: Sparkles,
  },
  {
    id: "reception",
    label: "Reception",
    blurb: "Rooming, bookings & front desk",
    headline: "Front desk",
    icon: ConciergeBell,
  },
  {
    id: "kitchen",
    label: "Kitchen",
    blurb: "Sattvic diet & meal service",
    headline: "Sattvic kitchen",
    icon: ChefHat,
  },
  {
    id: "patient",
    label: "Patient",
    blurb: "My plan, therapies & menu",
    headline: "My care plan",
    icon: UserRound,
  },
];

export function roleConfig(role: RoleId): RoleConfig {
  return ROLES.find((item) => item.id === role) ?? ROLES[0];
}
