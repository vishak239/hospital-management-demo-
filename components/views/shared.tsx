import { BedDouble, Sparkles, Stethoscope, type LucideIcon } from "lucide-react";
import { Badge, type Tone } from "@/components/ui/kit";
import type { Booking, Patient, RoomKind, RoomStatus } from "@/lib/types";

const ROOM_STATUS: Record<RoomStatus, { label: string; tone: Tone }> = {
  available: { label: "Available", tone: "moss" },
  occupied: { label: "Occupied", tone: "clay" },
  maintenance: { label: "Maintenance", tone: "sand" },
};

export function RoomStatusBadge({ status }: { status: RoomStatus }) {
  const config = ROOM_STATUS[status];
  return <Badge tone={config.tone}>{config.label}</Badge>;
}

const PATIENT_STATUS: Record<Patient["status"], { label: string; tone: Tone }> = {
  pre_consult: { label: "Checked in", tone: "clay" },
  inpatient: { label: "Inpatient", tone: "moss" },
  outpatient: { label: "Outpatient", tone: "sand" },
  discharged: { label: "Discharged", tone: "ink" },
};

export function PatientStatusBadge({ status }: { status: Patient["status"] }) {
  const config = PATIENT_STATUS[status];
  return <Badge tone={config.tone}>{config.label}</Badge>;
}

const BOOKING_STATUS: Record<Booking["status"], { label: string; tone: Tone }> = {
  scheduled: { label: "Scheduled", tone: "moss" },
  completed: { label: "Completed", tone: "ink" },
  cancelled: { label: "Cancelled", tone: "sand" },
};

export function BookingStatusBadge({ status }: { status: Booking["status"] }) {
  const config = BOOKING_STATUS[status];
  return <Badge tone={config.tone}>{config.label}</Badge>;
}

export const ROOM_KIND_ICON: Record<RoomKind, LucideIcon> = {
  consultation: Stethoscope,
  therapy: Sparkles,
  ward: BedDouble,
};

export const ROOM_KIND_LABEL: Record<RoomKind, string> = {
  consultation: "Consultation",
  therapy: "Therapy",
  ward: "Ward",
};
