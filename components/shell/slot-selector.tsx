"use client";

import { TIME_SLOTS } from "@/lib/slots";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { cn } from "@/lib/utils";

export function SlotSelector() {
  const { activeSlotId, setActiveSlotId, data } = useDemoData();

  return (
    <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1">
      {TIME_SLOTS.map((slot) => {
        const isActive = slot.id === activeSlotId;
        const count = data.bookings.filter(
          (booking) => booking.slotId === slot.id && booking.status !== "cancelled",
        ).length;

        return (
          <button
            key={slot.id}
            type="button"
            onClick={() => setActiveSlotId(slot.id)}
            aria-pressed={isActive}
            className={cn(
              "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium tabular-nums transition",
              isActive
                ? "border-moss-700 bg-moss-800 text-moss-50 shadow-sm"
                : "border-sand-200 bg-white/70 text-ink-soft hover:border-moss-300 hover:text-moss-700",
            )}
          >
            {slot.label}
            {count > 0 ? (
              <span
                className={cn(
                  "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]",
                  isActive ? "bg-moss-50/20 text-moss-50" : "bg-moss-50 text-moss-700",
                )}
              >
                {count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
