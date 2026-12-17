import type { Booking, DemoData, Patient, Vitals } from "./types";

const DAY_MS = 86_400_000;

export function dayOfStay(patient: Patient, today: string): { day: number; total?: number } {
  const admitted = new Date(`${patient.admittedOn}T00:00:00Z`).getTime();
  const now = new Date(`${today}T00:00:00Z`).getTime();
  if (!Number.isFinite(admitted) || !Number.isFinite(now)) return { day: 1, total: patient.plannedDays };
  const day = Math.floor((now - admitted) / DAY_MS) + 1;
  return { day: Math.max(1, day), total: patient.plannedDays };
}

export function formatBp(bp: string): string {
  return bp && bp !== "—" ? bp : "—";
}

export function formatSugar(value: number): string {
  return value > 0 ? String(value) : "—";
}

export function formatWeight(value: number): string {
  return value > 0 ? value.toFixed(1) : "—";
}

export function hasVitals(vitals: Vitals): boolean {
  return Boolean(vitals.bp && vitals.bp !== "—") || vitals.sugar > 0 || vitals.weight > 0;
}

export function vitalsTrend(patient: Patient): string {
  const admission = patient.admissionVitals;
  const current = patient.currentVitals;
  return `BP ${formatBp(admission.bp)} → ${formatBp(current.bp)} · Sugar ${formatSugar(
    admission.sugar,
  )} → ${formatSugar(current.sugar)} · ${formatWeight(admission.weight)} → ${formatWeight(
    current.weight,
  )} kg`;
}

export function isAllergyRecorded(allergies: string): boolean {
  const value = allergies.trim().toLowerCase();
  return Boolean(value) && !value.startsWith("none") && value !== "not recorded";
}

export function patientBookings(data: DemoData, patientId: string): Booking[] {
  return data.bookings.filter((booking) => booking.patientId === patientId);
}
