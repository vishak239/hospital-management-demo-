"use client";

import { Leaf, RotateCcw } from "lucide-react";
import { RoleSwitcher } from "./role-switcher";
import { useDemoData } from "@/components/providers/demo-data-provider";

export function Sidebar() {
  const { resetDemoData, hydrated } = useDemoData();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col bg-moss-900 px-4 py-6 lg:flex">
      <div className="flex items-center gap-3 px-2">
        <span className="grid size-10 place-items-center rounded-xl bg-moss-300 text-moss-900">
          <Leaf className="size-5" />
        </span>
        <div className="leading-tight">
          <p className="font-display text-lg font-semibold tracking-tight text-white">
            Sattva
          </p>
          <p className="text-[11px] uppercase tracking-[0.16em] text-moss-300">
            Naturopathy Hospital
          </p>
        </div>
      </div>

      <div className="mt-8 flex-1 overflow-y-auto">
        <RoleSwitcher />
      </div>

      <div className="mt-4 space-y-3 border-t border-moss-50/10 pt-4">
        <button
          type="button"
          onClick={resetDemoData}
          disabled={!hydrated}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-moss-50/10 px-3 py-2.5 text-xs font-medium text-moss-100 ring-1 ring-moss-50/15 transition hover:bg-moss-50/15 disabled:opacity-50"
        >
          <RotateCcw className="size-3.5" />
          Reset demo data
        </button>
        <p className="px-1 text-[10px] leading-relaxed text-moss-300/70">
          Module 2 · AI voice & text commands. Diets, therapies and admissions
          persist in localStorage.
        </p>
      </div>
    </aside>
  );
}
