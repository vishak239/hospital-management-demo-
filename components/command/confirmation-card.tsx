"use client";

import { AlertTriangle, BedDouble, Check, Pencil, Sparkles, UtensilsCrossed } from "lucide-react";
import { Badge } from "@/components/ui/kit";
import { describeAction, type CommandAction, type CommandSource } from "@/lib/commands";
import { cn } from "@/lib/utils";

const SOURCE_LABEL: Record<CommandSource, string> = {
  gemini: "Gemini · gemini-2.5-flash",
  fallback: "Local parser · Gemini unavailable",
  local: "Local parser · offline",
};

const ACTION_ICON = {
  admit_patient: BedDouble,
  discharge_patient: BedDouble,
  update_diet: UtensilsCrossed,
  cancel_diet: UtensilsCrossed,
  schedule_therapy: Sparkles,
  cancel_therapy: Sparkles,
} as const;

export function ConfirmationCard({
  actions,
  source,
  warnings,
  onConfirm,
  onEdit,
}: {
  actions: CommandAction[];
  source: CommandSource;
  warnings: string[];
  onConfirm: () => void;
  onEdit: () => void;
}) {
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-moss-200 bg-white shadow-panel">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-sand-200/80 bg-moss-50/60 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="size-3.5 text-moss-700" />
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-moss-700">
            AI understood
          </p>
        </div>
        <Badge tone={source === "gemini" ? "moss" : "sand"}>{SOURCE_LABEL[source]}</Badge>
      </header>

      <ul className="divide-y divide-sand-200/70">
        {actions.map((action, index) => {
          const { title, details } = describeAction(action);
          const Icon = ACTION_ICON[action.type];
          return (
            <li key={`${action.type}-${index}`} className="flex gap-3 px-4 py-3">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-moss-50 text-moss-700 ring-1 ring-moss-100">
                <Icon className="size-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">{title}</p>
                <ul className="mt-1 space-y-0.5">
                  {details.map((detail) => (
                    <li key={detail} className="text-[11px] leading-relaxed text-ink-soft/80">
                      {detail}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ul>

      {warnings.length > 0 ? (
        <div className="flex gap-2 border-t border-sand-200/70 bg-clay-100/50 px-4 py-2.5">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-clay-600" />
          <ul className="space-y-0.5">
            {warnings.map((warning) => (
              <li key={warning} className="text-[11px] leading-relaxed text-clay-600">
                {warning}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <footer className="flex flex-wrap items-center gap-2 border-t border-sand-200/80 px-4 py-3">
        <button
          type="button"
          onClick={onConfirm}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-xl bg-moss-800 px-3.5 py-2 text-xs font-medium text-moss-50",
            "transition hover:bg-moss-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss-500",
          )}
        >
          <Check className="size-3.5" />
          Confirm &amp; Dispatch
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sand-300 bg-white px-3.5 py-2 text-xs font-medium text-ink-soft transition hover:border-moss-300 hover:text-moss-700"
        >
          <Pencil className="size-3.5" />
          Edit
        </button>
        <p className="text-[11px] text-ink-soft/60">
          Nothing is saved until you dispatch.
        </p>
      </footer>
    </div>
  );
}
