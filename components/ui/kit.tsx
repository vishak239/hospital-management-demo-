import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-sand-200/80 bg-white/85 shadow-panel backdrop-blur-sm",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  subtitle,
  icon: Icon,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  action?: ReactNode;
}) {
  return (
    <header className="flex items-start justify-between gap-4 border-b border-sand-200/70 px-5 py-4">
      <div className="flex items-start gap-3">
        {Icon ? (
          <span className="mt-0.5 grid size-9 place-items-center rounded-xl bg-moss-50 text-moss-700 ring-1 ring-moss-100">
            <Icon className="size-4" />
          </span>
        ) : null}
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight text-ink">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-0.5 text-xs text-ink-soft/80">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {action}
    </header>
  );
}

const TONES = {
  moss: "bg-moss-50 text-moss-700 ring-moss-200",
  clay: "bg-clay-100 text-clay-600 ring-clay-400/40",
  sand: "bg-sand-100 text-ink-soft ring-sand-300",
  ink: "bg-moss-800 text-moss-50 ring-moss-900",
} as const;

export type Tone = keyof typeof TONES;

export function Badge({
  children,
  tone = "sand",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Stat({
  label,
  value,
  hint,
  icon: Icon,
  tone = "moss",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: Tone;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-soft/70">
          {label}
        </p>
        <span
          className={cn(
            "grid size-8 place-items-center rounded-lg ring-1",
            TONES[tone],
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-ink-soft/75">{hint}</p> : null}
    </Card>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-sand-300 bg-sand-50/60 px-4 py-8 text-center text-sm text-ink-soft/70">
      {message}
    </div>
  );
}
