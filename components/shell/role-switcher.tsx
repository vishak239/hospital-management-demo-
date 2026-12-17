"use client";

import { ROLES } from "@/lib/roles";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { cn } from "@/lib/utils";

export function RoleSwitcher({ variant = "sidebar" }: { variant?: "sidebar" | "inline" }) {
  const { role, setRole } = useDemoData();

  if (variant === "inline") {
    return (
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
        {ROLES.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === role;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRole(item.id)}
              aria-pressed={isActive}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition",
                isActive
                  ? "border-moss-700 bg-moss-800 text-moss-50"
                  : "border-sand-200 bg-white/70 text-ink-soft hover:border-moss-300",
              )}
            >
              <Icon className="size-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <nav aria-label="Switch role" className="flex flex-col gap-1">
      <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-moss-300">
        View as
      </p>
      {ROLES.map((item) => {
        const Icon = item.icon;
        const isActive = item.id === role;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setRole(item.id)}
            aria-pressed={isActive}
            className={cn(
              "group flex items-start gap-3 rounded-xl px-3 py-2.5 text-left transition",
              isActive
                ? "bg-moss-50/10 ring-1 ring-moss-400/40"
                : "hover:bg-moss-50/5",
            )}
          >
            <span
              className={cn(
                "mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg transition",
                isActive
                  ? "bg-moss-300 text-moss-900"
                  : "bg-moss-50/10 text-moss-200 group-hover:text-moss-100",
              )}
            >
              <Icon className="size-4" />
            </span>
            <span className="min-w-0">
              <span
                className={cn(
                  "block text-sm font-medium",
                  isActive ? "text-white" : "text-moss-100",
                )}
              >
                {item.label}
              </span>
              <span className="block truncate text-[11px] text-moss-300">
                {item.blurb}
              </span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}
