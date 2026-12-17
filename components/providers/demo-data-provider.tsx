"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CommandAction } from "@/lib/commands";
import { applyCommandActions } from "@/lib/dispatch";
import { createSeedData } from "@/lib/seed";
import { slotForHour } from "@/lib/slots";
import {
  clearDemoData,
  loadDemoData,
  ROLE_STORAGE_KEY,
  saveDemoData,
} from "@/lib/storage";
import type { Booking, DemoData, RoleId } from "@/lib/types";

type BookingInput = Omit<Booking, "id" | "status">;

interface DemoDataContextValue {
  data: DemoData;
  role: RoleId;
  hydrated: boolean;
  activeSlotId: string;
  setRole: (role: RoleId) => void;
  setActiveSlotId: (slotId: string) => void;
  scheduleBooking: (input: BookingInput) => { ok: boolean; error?: string };
  completeBooking: (bookingId: string) => void;
  dispatchCommand: (
    actions: CommandAction[],
    today: string,
  ) => { summaries: string[]; errors: string[] };
  resetDemoData: () => void;
}

const DemoDataContext = createContext<DemoDataContextValue | null>(null);

const ROLES: RoleId[] = [
  "admin",
  "nurse",
  "doctor",
  "therapist",
  "reception",
  "kitchen",
  "patient",
];

function isRole(value: string | null): value is RoleId {
  return value !== null && ROLES.includes(value as RoleId);
}

export function DemoDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DemoData>(createSeedData);
  const [role, setRoleState] = useState<RoleId>("admin");
  const [activeSlotId, setActiveSlotId] = useState<string>(
    () => slotForHour(new Date().getHours()).id,
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setData(loadDemoData());
    setActiveSlotId(slotForHour(new Date().getHours()).id);

    try {
      const storedRole = window.localStorage.getItem(ROLE_STORAGE_KEY);
      if (isRole(storedRole)) setRoleState(storedRole);
    } catch {
      // ignore unreadable storage
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveDemoData(data);
  }, [data, hydrated]);

  const setRole = useCallback((next: RoleId) => {
    setRoleState(next);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const scheduleBooking = useCallback(
    (input: BookingInput) => {
      const clash = data.bookings.find(
        (booking) =>
          booking.status !== "cancelled" &&
          booking.slotId === input.slotId &&
          (booking.roomId === input.roomId || booking.patientId === input.patientId),
      );

      if (clash) {
        return {
          ok: false,
          error:
            clash.patientId === input.patientId
              ? "That patient already has a therapy booked in this slot."
              : "That room is already booked for this slot.",
        };
      }

      setData((current) => ({
        ...current,
        bookings: [
          ...current.bookings,
          { ...input, id: `bk-${Date.now()}`, status: "scheduled" },
        ],
      }));

      return { ok: true };
    },
    [data.bookings],
  );

  const completeBooking = useCallback((bookingId: string) => {
    setData((current) => ({
      ...current,
      bookings: current.bookings.map((booking) =>
        booking.id === bookingId ? { ...booking, status: "completed" } : booking,
      ),
    }));
  }, []);

  const dispatchCommand = useCallback(
    (actions: CommandAction[], today: string) => {
      const outcome = applyCommandActions(data, actions, today);
      if (outcome.summaries.length > 0 || outcome.errors.length === 0) {
        setData(outcome.data);
      }
      return { summaries: outcome.summaries, errors: outcome.errors };
    },
    [data],
  );

  const resetDemoData = useCallback(() => {
    clearDemoData();
    setData(createSeedData());
    setRoleState("admin");
    setActiveSlotId(slotForHour(new Date().getHours()).id);
  }, []);

  const value = useMemo<DemoDataContextValue>(
    () => ({
      data,
      role,
      hydrated,
      activeSlotId,
      setRole,
      setActiveSlotId,
      scheduleBooking,
      completeBooking,
      dispatchCommand,
      resetDemoData,
    }),
    [
      data,
      role,
      hydrated,
      activeSlotId,
      setRole,
      scheduleBooking,
      completeBooking,
      dispatchCommand,
      resetDemoData,
    ],
  );

  return <DemoDataContext.Provider value={value}>{children}</DemoDataContext.Provider>;
}

export function useDemoData() {
  const context = useContext(DemoDataContext);
  if (!context) {
    throw new Error("useDemoData must be used inside <DemoDataProvider>");
  }
  return context;
}
