import type { Patient } from "./types";

const SIGNATURE = "— Prakriti Naturopathy & Wellness Center";

export function followUpMessage(patient: Patient): string {
  const firstName = patient.name.split(" ")[0] || patient.name;
  return [
    `Vanakkam ${firstName}! Prakriti Naturopathy & Wellness Center-la follow panna maari innaikku morning diet eduthukittingala? Ungaloda home diet plan-ai continue pannunga!`,
    `Neenga discharge aana ${patient.primaryConcern} pathi sandhegam irundha, indha number-ku reply pannunga — naanga help panrom.`,
    SIGNATURE,
  ].join("\n\n");
}

export function whatsappLink(patient: Patient, message = followUpMessage(patient)): string {
  const digits = patient.phone.replace(/\D/g, "");
  const withCountry = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${withCountry}?text=${encodeURIComponent(message)}`;
}
