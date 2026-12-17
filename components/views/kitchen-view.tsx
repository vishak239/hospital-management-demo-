"use client";

import { useMemo } from "react";
import { ChefHat, Coffee, Moon, Salad, Soup, UtensilsCrossed } from "lucide-react";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, Stat } from "@/components/ui/kit";
import { MEAL_WINDOW_TIME } from "@/lib/commands";
import { buildLookups } from "@/lib/lookups";
import type { MealSlot, MealWindow } from "@/lib/types";
import { titleCase } from "@/lib/utils";

const MEALS: Array<{ id: MealSlot; label: string; icon: typeof Coffee }> = [
  { id: "breakfast", label: "Breakfast", icon: Coffee },
  { id: "lunch", label: "Lunch", icon: Soup },
  { id: "dinner", label: "Dinner", icon: Moon },
  { id: "drink", label: "Drinks & Kadha", icon: Salad },
];

export function KitchenView() {
  const { data } = useDemoData();
  const lookups = useMemo(() => buildLookups(data), [data]);

  const inpatients = data.patients.filter((patient) => patient.status === "inpatient");
  const totalCalories = data.menuItems.reduce((sum, item) => sum + item.calories, 0);
  const activeDiets = data.diets.filter((diet) => diet.status === "active");
  const dietWindows: MealWindow[] = ["morning", "afternoon", "evening"];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Menu items"
          value={String(data.menuItems.length)}
          hint={`${MEALS.length} meal windows`}
          icon={UtensilsCrossed}
        />
        <Stat
          label="Inpatients to serve"
          value={String(inpatients.length)}
          hint="Sattvic diet, three meals a day"
          icon={ChefHat}
          tone="clay"
        />
        <Stat
          label="Avg. plate energy"
          value={`${Math.round(totalCalories / data.menuItems.length)} kcal`}
          hint="Across the full menu"
          icon={Salad}
          tone="ink"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {MEALS.map((meal) => {
          const Icon = meal.icon;
          const items = data.menuItems.filter((item) => item.meal === meal.id);
          return (
            <Card key={meal.id}>
              <CardHeader
                title={meal.label}
                subtitle={`${items.length} item${items.length === 1 ? "" : "s"}`}
                icon={Icon}
              />
              <div className="space-y-3 p-4">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-sand-200 bg-sand-50/50 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium leading-snug text-ink">
                        {item.name}
                      </p>
                      <span className="shrink-0 text-[11px] tabular-nums text-ink-soft/70">
                        {item.calories} kcal
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink-soft/80">
                      {item.description}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Badge tone="moss">{titleCase(item.dosha)}</Badge>
                      {item.tags.map((tag) => (
                        <Badge key={tag} tone="sand">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader
          title="Prescribed diets"
          subtitle="Time-slotted diet orders — updated live by the AI command bar"
          icon={UtensilsCrossed}
          action={<Badge tone="moss">{activeDiets.length} active</Badge>}
        />
        <div className="grid gap-4 p-5 sm:grid-cols-3">
          {dietWindows.map((meal) => {
            const items = activeDiets.filter((diet) => diet.meal === meal);
            return (
              <div key={meal}>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-moss-700">
                  {meal} · {MEAL_WINDOW_TIME[meal]}
                </p>
                {items.length === 0 ? (
                  <p className="text-[11px] text-ink-soft/60">Nothing prescribed.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {items.map((diet) => {
                      const patient = lookups.patientById.get(diet.patientId);
                      const room = patient?.roomId ? lookups.roomById.get(patient.roomId) : null;
                      return (
                        <li
                          key={diet.id}
                          className="rounded-lg bg-sand-50 px-2.5 py-1.5 text-xs text-ink"
                        >
                          <span className="font-medium">{diet.label}</span>
                          <span className="mt-0.5 block text-[10px] text-ink-soft/70">
                            Room {room?.number ?? "—"} · {patient?.name ?? "Unknown"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Diet roster"
          subtitle="Inpatients currently on the sattvic protocol"
          icon={ChefHat}
          action={<Badge tone="moss">{inpatients.length} plates</Badge>}
        />
        <div className="divide-y divide-sand-200/70">
          {inpatients.map((patient) => (
            <div
              key={patient.id}
              className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"
            >
              <div>
                <p className="text-sm font-medium text-ink">{patient.name}</p>
                <p className="text-[11px] text-ink-soft/75">
                  {patient.primaryConcern} ·{" "}
                  {patient.roomId
                    ? `Room ${lookups.roomById.get(patient.roomId)?.number ?? "—"}`
                    : "No room"}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {patient.therapyIds.slice(0, 2).map((therapyId) => (
                  <Badge key={therapyId} tone="sand">
                    post-{lookups.therapyById.get(therapyId)?.name ?? "therapy"}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
