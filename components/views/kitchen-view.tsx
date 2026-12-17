"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Check,
  ChefHat,
  ClipboardList,
  Coffee,
  Moon,
  Salad,
  Soup,
  Undo2,
  UtensilsCrossed,
} from "lucide-react";
import { DeliveryBanner } from "@/components/kitchen/delivery-banner";
import { useKitchenClock } from "@/components/kitchen/use-kitchen-clock";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/kit";
import { MEAL_WINDOW_TIME } from "@/lib/commands";
import {
  formatDeliveryStamp,
  kitchenRows,
  kitchenSummary,
  PREP_SUMMARY_TIME,
  prepTotals,
  WINDOW_FILTERS,
  windowForSlotId,
  type DeliveryState,
  type DietRow,
  type WindowFilter,
} from "@/lib/kitchen";
import { slotLabel } from "@/lib/slots";
import type { MealSlot } from "@/lib/types";
import { cn, titleCase } from "@/lib/utils";

const STATUS_STYLE: Record<DeliveryState, { label: string; chip: string }> = {
  pending: { label: "Pending", chip: "bg-amber-100 text-amber-700 ring-amber-300" },
  delivered: { label: "Delivered", chip: "bg-moss-100 text-moss-700 ring-moss-200" },
  late: { label: "Late", chip: "bg-clay-100 text-clay-600 ring-clay-400/50" },
  cancelled: { label: "Cancelled", chip: "bg-sand-100 text-ink-soft/60 ring-sand-300" },
};

const MEALS: Array<{ id: MealSlot; label: string; icon: typeof Coffee }> = [
  { id: "breakfast", label: "Breakfast", icon: Coffee },
  { id: "lunch", label: "Lunch", icon: Soup },
  { id: "dinner", label: "Dinner", icon: Moon },
  { id: "drink", label: "Drinks & Kadha", icon: Salad },
];

const TRACKER_GRID =
  "grid grid-cols-2 gap-x-4 gap-y-2 px-5 py-3 sm:grid-cols-[56px_76px_1.1fr_1.3fr_116px_118px_auto] sm:items-center sm:gap-3";

function Cell({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <span className="mb-0.5 block text-[9px] uppercase tracking-[0.12em] text-ink-soft/45 sm:hidden">
        {label}
      </span>
      {children}
    </div>
  );
}

function StatusChip({ row }: { row: DietRow }) {
  const style = STATUS_STYLE[row.state];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1",
        style.chip,
      )}
    >
      {row.state === "delivered" ? <Check className="size-2.5" /> : null}
      {style.label}
      {row.state === "delivered" && row.diet.deliveredAt ? (
        <span className="tabular-nums opacity-80">{formatDeliveryStamp(row.diet.deliveredAt)}</span>
      ) : null}
    </span>
  );
}

function TrackerRow({
  row,
  onDeliver,
  onUndo,
}: {
  row: DietRow;
  onDeliver: (dietId: string) => void;
  onUndo: (dietId: string) => void;
}) {
  const { diet, patient, room, state } = row;
  const cancelled = state === "cancelled";

  return (
    <li className={cn(TRACKER_GRID, "border-t border-sand-200/60", cancelled && "bg-sand-50/40")}>
      <Cell label="Time">
        <span className="text-xs font-semibold tabular-nums text-ink">{diet.time}</span>
      </Cell>

      <Cell label="Room">
        <span className="inline-block rounded-md bg-sand-100 px-1.5 py-0.5 text-[11px] font-medium text-ink">
          Room {room?.number ?? "—"}
        </span>
      </Cell>

      <Cell label="Patient">
        <p className={cn("truncate text-xs font-medium text-ink", cancelled && "line-through")}>
          {patient?.name ?? "Unknown"}
        </p>
        <p className="truncate text-[10px] text-ink-soft/60">
          {patient?.primaryConcern ?? "—"}
        </p>
      </Cell>

      <Cell label="Diet item">
        <p
          className={cn(
            "text-xs text-ink",
            cancelled && "text-ink-soft/50 line-through decoration-clay-400",
          )}
        >
          {diet.label}
        </p>
        <p className="text-[10px] capitalize text-ink-soft/60">
          {diet.meal} · {MEAL_WINDOW_TIME[diet.meal]}
        </p>
      </Cell>

      <Cell label="Caretaker">
        <p className="truncate text-[11px] text-ink-soft/85">{diet.caretaker}</p>
      </Cell>

      <Cell label="Status">
        <StatusChip row={row} />
      </Cell>

      <Cell label="Action" className="col-span-2 sm:col-span-1 sm:justify-self-end">
        {cancelled ? (
          <span className="text-[10px] uppercase tracking-[0.1em] text-ink-soft/50">Not prepped</span>
        ) : state === "delivered" ? (
          <button
            type="button"
            onClick={() => onUndo(diet.id)}
            className="inline-flex items-center gap-1 rounded-lg border border-sand-300 bg-white px-2.5 py-1 text-[11px] font-medium text-ink-soft transition hover:bg-sand-50"
          >
            <Undo2 className="size-3" />
            Undo
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onDeliver(diet.id)}
            className="inline-flex items-center gap-1 rounded-lg bg-moss-800 px-2.5 py-1 text-[11px] font-medium text-moss-50 transition hover:bg-moss-700"
          >
            <Check className="size-3" />
            Mark delivered
          </button>
        )}
      </Cell>
    </li>
  );
}

export function KitchenView() {
  const { data, activeSlotId, markDietDelivered, undoDietDelivery } = useDemoData();
  const now = useKitchenClock();
  const [filter, setFilter] = useState<WindowFilter>(() => windowForSlotId(activeSlotId));

  useEffect(() => {
    setFilter(windowForSlotId(activeSlotId));
  }, [activeSlotId]);

  const allRows = useMemo(() => kitchenRows(data, "all", now), [data, now]);
  const rows = useMemo(() => kitchenRows(data, filter, now), [data, filter, now]);
  const summary = useMemo(() => kitchenSummary(rows, now), [rows, now]);
  const allSummary = useMemo(() => kitchenSummary(allRows, now), [allRows, now]);
  const prep = useMemo(() => prepTotals(rows), [rows]);
  const prepCount = prep.reduce((total, entry) => total + entry.count, 0);

  return (
    <div className="space-y-5">
      <DeliveryBanner summary={allSummary} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-sand-100 p-1">
          {WINDOW_FILTERS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setFilter(entry.id)}
              aria-pressed={filter === entry.id}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition",
                filter === entry.id
                  ? "bg-white text-ink shadow-sm"
                  : "text-ink-soft/70 hover:text-ink",
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <p className="text-[10px] uppercase tracking-[0.12em] text-ink-soft/55">
          Following header slot {slotLabel(activeSlotId)} · updates live
        </p>
      </div>

      <Card>
        <CardHeader
          title="Kitchen prep sheet"
          subtitle={`Auto-aggregated at ${PREP_SUMMARY_TIME} from every active diet order`}
          icon={ClipboardList}
          action={
            <Badge tone="moss">
              {prepCount} portions · {prep.length} dish{prep.length === 1 ? "" : "es"}
            </Badge>
          }
        />
        {prep.length === 0 ? (
          <div className="p-5">
            <EmptyState message="No active diets in this slot — nothing to prep." />
          </div>
        ) : (
          <>
            <div className="grid gap-2.5 p-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {prep.map((entry) => (
                <div
                  key={entry.label}
                  className="rounded-xl border border-moss-200/70 bg-moss-50/60 px-3 py-2.5"
                >
                  <p className="font-display text-lg font-semibold leading-tight text-moss-800">
                    {entry.count}×{" "}
                    <span className="text-sm font-medium text-ink">{entry.label}</span>
                  </p>
                  <p className="mt-0.5 text-[10px] tabular-nums text-ink-soft/65">
                    {entry.times.join(" · ")}
                  </p>
                </div>
              ))}
            </div>
            <p className="border-t border-sand-200/70 px-5 py-2.5 text-[10px] text-ink-soft/55">
              Cancelled orders are excluded, so the kitchen never cooks a tray that the doctor
              has already withdrawn.
            </p>
          </>
        )}
      </Card>

      <Card>
        <CardHeader
          title="Room-by-room delivery tracker"
          subtitle="Mark each tray delivered — the banner, prep counts and admin board follow instantly"
          icon={UtensilsCrossed}
          action={
            <Badge tone={summary.late > 0 ? "clay" : "moss"}>
              {summary.late > 0 ? `${summary.late} late` : `${summary.pending} pending`}
            </Badge>
          }
        />

        <div className="hidden sm:grid sm:grid-cols-[56px_76px_1.1fr_1.3fr_116px_118px_auto] sm:gap-3 sm:px-5 sm:py-2 sm:text-[9px] sm:uppercase sm:tracking-[0.12em] sm:text-ink-soft/50">
          <span>Time</span>
          <span>Room</span>
          <span>Patient</span>
          <span>Diet item</span>
          <span>Caretaker</span>
          <span>Status</span>
          <span className="justify-self-end">Action</span>
        </div>

        {rows.length === 0 ? (
          <div className="p-5">
            <EmptyState message="No diet orders in this slot." />
          </div>
        ) : (
          <ul>
            {rows.map((row) => (
              <TrackerRow
                key={row.diet.id}
                row={row}
                onDeliver={markDietDelivered}
                onUndo={undoDietDelivery}
              />
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <details className="group">
          <summary className="flex cursor-pointer items-center justify-between px-5 py-4 text-sm font-medium text-ink">
            <span className="inline-flex items-center gap-2">
              <ChefHat className="size-4 text-moss-700" />
              Sattvic menu reference
            </span>
            <span className="text-[11px] font-normal text-ink-soft/60 group-open:hidden">
              {data.menuItems.length} dishes
            </span>
          </summary>
          <div className="grid gap-4 border-t border-sand-200/70 p-5 sm:grid-cols-2 xl:grid-cols-4">
            {MEALS.map((meal) => {
              const Icon = meal.icon;
              const items = data.menuItems.filter((item) => item.meal === meal.id);
              return (
                <div key={meal.id}>
                  <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-moss-700">
                    <Icon className="size-3.5" />
                    {meal.label}
                  </p>
                  <ul className="space-y-1.5">
                    {items.map((item) => (
                      <li key={item.id} className="rounded-lg bg-sand-50 px-2.5 py-1.5">
                        <p className="text-xs text-ink">{item.name}</p>
                        <p className="text-[10px] text-ink-soft/65">
                          {item.calories} kcal · {titleCase(item.dosha)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </details>
      </Card>
    </div>
  );
}
