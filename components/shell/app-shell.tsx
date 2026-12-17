"use client";

import type { ReactNode } from "react";
import { Leaf, RotateCcw } from "lucide-react";
import { LiveClock } from "./live-clock";
import { RoleSwitcher } from "./role-switcher";
import { Sidebar } from "./sidebar";
import { SlotSelector } from "./slot-selector";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { roleConfig } from "@/lib/roles";

export function AppShell({ children }: { children: ReactNode }) {
  const { role, resetDemoData, hydrated } = useDemoData();
  const current = roleConfig(role);

  return (
    <div className="min-h-screen bg-sand-50">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_-10%,rgba(47,130,81,0.10),transparent_55%),radial-gradient(circle_at_90%_10%,rgba(208,111,58,0.10),transparent_45%)]" />

      <Sidebar />

      <div className="relative lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-sand-200/80 bg-sand-50/85 backdrop-blur">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-moss-800 text-moss-100 lg:hidden">
                  <Leaf className="size-5" />
                </span>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-moss-600">
                    {current.label} console
                  </p>
                  <h1 className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                    {current.headline}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <LiveClock />
                <button
                  type="button"
                  onClick={resetDemoData}
                  disabled={!hydrated}
                  title="Reset demo data"
                  className="grid size-10 place-items-center rounded-xl border border-sand-200 bg-white/80 text-ink-soft transition hover:border-clay-400 hover:text-clay-600 disabled:opacity-50 lg:hidden"
                >
                  <RotateCcw className="size-4" />
                </button>
              </div>
            </div>

            <div className="mt-3 lg:hidden">
              <RoleSwitcher variant="inline" />
            </div>

            <div className="mt-3 border-t border-sand-200/70 pt-3">
              <SlotSelector />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        <footer className="mx-auto max-w-7xl px-4 pb-8 text-[11px] text-ink-soft/60 sm:px-6 lg:px-8">
          Demo workspace · data lives in React Context and localStorage only — no
          backend yet.
        </footer>
      </div>
    </div>
  );
}
