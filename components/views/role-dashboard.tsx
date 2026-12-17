"use client";

import { useDemoData } from "@/components/providers/demo-data-provider";
import { AdminView } from "./admin-view";
import { DoctorView } from "./doctor-view";
import { KitchenView } from "./kitchen-view";
import { NurseView } from "./nurse-view";
import { PatientView } from "./patient-view";
import { ReceptionView } from "./reception-view";
import { TherapistView } from "./therapist-view";

export function RoleDashboard() {
  const { role } = useDemoData();

  switch (role) {
    case "nurse":
      return <NurseView />;
    case "doctor":
      return <DoctorView />;
    case "therapist":
      return <TherapistView />;
    case "reception":
      return <ReceptionView />;
    case "kitchen":
      return <KitchenView />;
    case "patient":
      return <PatientView />;
    default:
      return <AdminView />;
  }
}
