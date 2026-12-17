"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2, Mic, Sparkles } from "lucide-react";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { ConfirmationCard } from "@/components/command/confirmation-card";
import { useSpeechRecognition } from "@/components/command/use-speech-recognition";
import { Badge } from "@/components/ui/kit";
import { parseCommandLocally } from "@/lib/command-parser";
import type { CommandContext, ParsedCommand } from "@/lib/commands";
import { cn } from "@/lib/utils";

export const SAMPLE_COMMANDS = [
  "Admit Arjun in Room 105 for 5 days for diabetes. Morning ash gourd juice, afternoon millet diet, evening steam bath",
  "Cancel evening steam bath for Room 102 today",
  "Change Room 101 morning diet to Bottle Gourd juice",
  "Discharge Room 101",
];

type VoiceLang = "en-IN" | "ta-IN";

const LANGUAGES: Array<{ id: VoiceLang; label: string; title: string }> = [
  { id: "en-IN", label: "EN", title: "English (India)" },
  { id: "ta-IN", label: "TA", title: "Tamil (India)" },
];

const LANGUAGE_KEY = "sattva-voice-lang";

interface Feedback {
  kind: "success" | "error" | "info";
  lines: string[];
}

interface PendingCommand extends ParsedCommand {
  command: string;
}

const FEEDBACK_STYLE: Record<Feedback["kind"], string> = {
  success: "bg-moss-50 text-moss-700 ring-1 ring-moss-200",
  error: "bg-clay-100 text-clay-600 ring-1 ring-clay-400/40",
  info: "bg-sand-100 text-ink-soft ring-1 ring-sand-300",
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function CommandBar({
  surface,
  placeholder,
  className,
}: {
  surface: string;
  placeholder?: string;
  className?: string;
}) {
  const { data, dispatchCommand } = useDemoData();
  const [text, setText] = useState("");
  const [lang, setLang] = useState<VoiceLang>("en-IN");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PendingCommand | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LANGUAGE_KEY);
      if (stored === "en-IN" || stored === "ta-IN") setLang(stored);
    } catch {
      // ignore unreadable storage
    }
  }, []);

  const speech = useSpeechRecognition(lang, (transcript) => {
    setText((current) => (current ? `${current} ${transcript}`.trim() : transcript));
    inputRef.current?.focus();
  });

  function changeLanguage(next: VoiceLang) {
    setLang(next);
    try {
      window.localStorage.setItem(LANGUAGE_KEY, next);
    } catch {
      // ignore
    }
  }

  const runCommand = useCallback(
    async (command: string) => {
      const trimmed = command.trim();
      if (!trimmed || busy) return;

      setBusy(true);
      setFeedback(null);
      setResult(null);

      const context: CommandContext = {
        rooms: data.rooms.map((room) => ({ number: room.number, name: room.name })),
        therapies: data.therapies.map((therapy) => therapy.name),
        today: todayISO(),
      };

      let parsed: ParsedCommand;
      try {
        const response = await fetch("/api/parse-command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: trimmed, ...context }),
          signal: AbortSignal.timeout(20_000),
        });
        if (!response.ok) throw new Error(`parse failed (${response.status})`);

        const payload = (await response.json()) as Partial<ParsedCommand>;
        parsed = {
          source: payload.source ?? "fallback",
          actions: payload.actions ?? [],
          summary: payload.summary ?? "",
          warnings: payload.warnings ?? [],
        };
      } catch {
        parsed = { source: "local", ...parseCommandLocally(trimmed, context) };
      }

      if (parsed.actions.length === 0) {
        setFeedback({
          kind: "info",
          lines: [parsed.summary, ...parsed.warnings].filter(Boolean),
        });
      } else {
        setResult({ ...parsed, command: trimmed });
      }

      setBusy(false);
    },
    [busy, data],
  );

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    void runCommand(text);
  }

  function handleConfirm() {
    if (!result) return;
    const outcome = dispatchCommand(result.actions, todayISO());
    setResult(null);
    setText("");
    setFeedback({
      kind: outcome.errors.length > 0 ? "error" : "success",
      lines: [...outcome.summaries, ...outcome.errors],
    });
  }

  function handleEdit() {
    if (result) setText(result.command);
    setResult(null);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  const hint = speech.error
    ? speech.error
    : speech.supported === false
      ? "Voice input isn't supported in this browser — type your command instead."
      : null;

  return (
    <div
      className={cn(
        "rounded-2xl border border-sand-200/80 bg-white/85 shadow-panel backdrop-blur-sm",
        className,
      )}
    >
      <div className="flex items-center gap-2 px-2.5 py-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-moss-800 text-moss-100">
          <Sparkles className="size-4" />
        </span>

        <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 items-center gap-1.5">
          <label htmlFor={`command-${surface}`} className="sr-only">
            AI command for {surface}
          </label>
          <input
            id={`command-${surface}`}
            ref={inputRef}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={placeholder ?? "Type or speak a command — e.g. “Discharge Room 101”"}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent px-1 text-sm text-ink outline-none placeholder:text-ink-soft/50"
          />

          <div className="flex shrink-0 items-center rounded-lg bg-sand-100 p-0.5">
            {LANGUAGES.map((language) => (
              <button
                key={language.id}
                type="button"
                onClick={() => changeLanguage(language.id)}
                aria-pressed={lang === language.id}
                title={language.title}
                className={cn(
                  "rounded-md px-2 py-1 text-[10px] font-medium transition",
                  lang === language.id
                    ? "bg-white text-moss-700 shadow-sm"
                    : "text-ink-soft/70 hover:text-moss-700",
                )}
              >
                {language.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={speech.toggle}
            aria-label={speech.listening ? "Stop voice input" : "Start voice input"}
            aria-pressed={speech.listening}
            className={cn(
              "relative grid size-8 shrink-0 place-items-center rounded-full transition",
              speech.listening
                ? "bg-clay-500 text-white"
                : "text-ink-soft hover:bg-sand-100 hover:text-moss-700",
            )}
          >
            {speech.listening ? (
              <span className="absolute inset-0 animate-ping rounded-full bg-clay-400/40" />
            ) : null}
            <Mic className="relative size-4" />
          </button>

          <button
            type="submit"
            disabled={busy || !text.trim()}
            aria-label="Send command"
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full transition",
              busy || !text.trim()
                ? "bg-sand-200 text-ink-soft/50"
                : "bg-moss-800 text-moss-50 hover:bg-moss-700",
            )}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
          </button>
        </form>
      </div>

      {speech.listening || speech.interim ? (
        <p className="px-3 pb-2 text-[11px] italic text-moss-700">
          {speech.interim || "Listening…"}
        </p>
      ) : null}

      {hint ? <p className="px-3 pb-2 text-[11px] text-ink-soft/60">{hint}</p> : null}

      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-sand-200/70 px-2.5 py-2">
        <span className="shrink-0 pl-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-soft/50">
          Try
        </span>
        {SAMPLE_COMMANDS.map((command) => (
          <button
            key={command}
            type="button"
            title={command}
            onClick={() => {
              setText(command);
              void runCommand(command);
            }}
            className="max-w-[15rem] shrink-0 truncate rounded-full border border-sand-200 bg-sand-50 px-3 py-1 text-[11px] text-ink-soft transition hover:border-moss-300 hover:text-moss-700"
          >
            {command}
          </button>
        ))}
        <Badge tone="sand" className="ml-auto shrink-0">
          {surface}
        </Badge>
      </div>

      {feedback ? (
        <div
          role="status"
          aria-live="polite"
          className={cn("mx-2.5 mb-2.5 space-y-0.5 rounded-xl px-3 py-2", FEEDBACK_STYLE[feedback.kind])}
        >
          {feedback.lines.map((line) => (
            <p key={line} className="text-[11px] leading-relaxed">
              {line}
            </p>
          ))}
        </div>
      ) : null}

      {result ? (
        <div className="px-2.5 pb-2.5">
          <ConfirmationCard
            actions={result.actions}
            source={result.source}
            warnings={result.warnings}
            onConfirm={handleConfirm}
            onEdit={handleEdit}
          />
        </div>
      ) : null}
    </div>
  );
}
