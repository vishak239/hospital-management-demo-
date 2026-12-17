import { summarizeActions, type CommandAction, type CommandContext, type ParseResult } from "./commands";
import type { MealWindow } from "./types";

const WINDOW_WORDS: Array<[RegExp, MealWindow]> = [
  [/\b(morning|breakfast|early)\b|காலை/i, "morning"],
  [/\b(afternoon|lunch|midday|noon)\b|மதியம்/i, "afternoon"],
  [/\b(evening|dinner|night|supper)\b|மாலை/i, "evening"],
];

const THERAPY_ALIASES: Array<[RegExp, string]> = [
  [/steam\s*(?:bath|room|therapy|sweat)?|ஸ்டீம்/i, "Steam Bath"],
  [/abhyanga|oil\s*massage|body\s*massage|massage/i, "Abhyanga"],
  [/shirodhara|shiro\s*dhara/i, "Shirodhara"],
  [/njavara\s*kizhi|njavarakizhi|rice\s*bolus/i, "Njavarakizhi"],
  [/pizhichil|oil\s*bath/i, "Pizhichil"],
  [/kati\s*basti/i, "Kati Basti"],
];

const DIET_WORDS =
  /\b(diet|meal|food|juice|soup|kadha|porridge|idli|khichdi|curry|buttermilk|drink|breakfast|lunch|dinner)\b|உணவு|சாறு/i;

function windowFromWord(word: string): MealWindow | undefined {
  return WINDOW_WORDS.find(([pattern]) => pattern.test(word))?.[1];
}

export function findWindow(text: string): MealWindow | undefined {
  return WINDOW_WORDS.find(([pattern]) => pattern.test(text))?.[1];
}

export function findRoomNumber(text: string): string | undefined {
  const explicit = text.match(/\b(?:room|அறை)\s*(?:no\.?|number|#)?\s*[:#-]?\s*(\d{2,3})\b/i);
  if (explicit) return explicit[1];
  const bare = text.match(/\b(\d{3})\b/);
  return bare?.[1];
}

function findDays(text: string): number | undefined {
  const match = text.match(/\b(\d{1,2})\s*(?:days?|nights?)\b/i);
  if (!match) return undefined;
  const days = Number(match[1]);
  return Number.isFinite(days) ? Math.min(30, Math.max(1, days)) : undefined;
}

function findPatientName(text: string): string | undefined {
  const patterns = [
    /\b(?:admit|admission\s+of|register|enrol|enroll)\s+([A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*)?)\s+(?:in|into|to|at)\b/i,
    /\b(?:patient|name)\s*[:\-]?\s*([A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*)?)\s+(?:in|into|to)\s+(?:room|அறை)/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return toTitleCase(match[1].trim());
  }
  return undefined;
}

function findCondition(text: string): string {
  const cleaned = text
    .replace(/\bfor\s+\d{1,2}\s*(?:days?|nights?)\b/gi, " ")
    .replace(/\b(?:room|அறை)\s*(?:no\.?|number)?\s*[:#-]?\s*\d{2,3}\b/gi, " ");

  const match = cleaned.match(/\bfor\s+([a-z][a-z0-9 &'/-]{2,40})/i);
  if (!match) return "General wellness";

  const condition = match[1]
    .replace(/\b(morning|afternoon|evening|breakfast|lunch|dinner|night)\b.*$/i, "")
    .replace(/\b(with|and|plus|for)\s*$/i, "")
    .replace(/[.,;]+$/, "")
    .trim();

  return condition ? toTitleCase(condition) : "General wellness";
}

function toTitleCase(value: string): string {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function resolveTherapyName(candidate: string, therapies: string[]): string | undefined {
  const needle = candidate.toLowerCase().trim();
  if (!needle) return undefined;

  const direct = therapies.find((name) => {
    const lower = name.toLowerCase();
    return lower === needle || lower.includes(needle) || needle.includes(lower);
  });
  if (direct) return direct;

  for (const [pattern, alias] of THERAPY_ALIASES) {
    if (pattern.test(needle)) {
      return therapies.find((name) => name.toLowerCase() === alias.toLowerCase()) ?? alias;
    }
  }
  return undefined;
}

export function findTherapy(text: string, therapies: string[]): string | undefined {
  const lower = text.toLowerCase();
  const byName = [...therapies]
    .sort((a, b) => b.length - a.length)
    .find((name) => lower.includes(name.toLowerCase()));
  if (byName) return byName;

  for (const [pattern, alias] of THERAPY_ALIASES) {
    if (pattern.test(lower)) {
      return therapies.find((name) => name.toLowerCase() === alias.toLowerCase()) ?? alias;
    }
  }
  return undefined;
}

interface WindowItem {
  window: MealWindow;
  text: string;
}

function extractWindowItems(text: string): WindowItem[] {
  const matches = [...text.matchAll(/\b(morning|afternoon|evening|breakfast|lunch|dinner|night)\b|காலை|மதியம்|மாலை/gi)];
  const items: WindowItem[] = [];

  matches.forEach((match, index) => {
    const start = (match.index ?? 0) + match[0].length;
    const end = index + 1 < matches.length ? (matches[index + 1].index ?? text.length) : text.length;
    const mealWindow = windowFromWord(match[0]);

    const segment = text
      .slice(start, end)
      .replace(/^[\s:,-]+/, "")
      .replace(/\b(?:for|in|to|at)\s+(?:room|அறை)\s*\d{2,3}\b.*$/i, "")
      .replace(/\btoday\b/gi, "")
      .replace(/^and\s+/i, "")
      .replace(/[\s,;.]+$/, "")
      .trim();

    if (mealWindow && segment) items.push({ window: mealWindow, text: segment });
  });

  return items;
}

function cleanDietLabel(text: string): string {
  const label = text
    .replace(/^(?:diet|meal|food)\s+/i, "")
    .replace(/^(?:a|an|the)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return toTitleCase(label || text.trim());
}

function findNewValue(text: string): string | undefined {
  const match = text.match(/\b(?:to|as)\s+(.+)$/i);
  if (!match?.[1]) return undefined;
  const value = match[1].replace(/[\s,;.]+$/, "").trim();
  return value || undefined;
}

export function parseCommandLocally(text: string, ctx: CommandContext): ParseResult {
  const raw = text.replace(/\s+/g, " ").trim();
  const lower = raw.toLowerCase();
  const warnings: string[] = [];

  if (!raw) {
    return { actions: [], summary: "Type or speak a command first.", warnings };
  }

  const roomNumber = findRoomNumber(raw);
  if (!roomNumber) {
    return {
      actions: [],
      summary: "I need a room number — try “Discharge Room 101”.",
      warnings: ["No room number found in the command."],
    };
  }

  if (!ctx.rooms.some((room) => room.number === roomNumber)) {
    warnings.push(`Room ${roomNumber} is not on the floor map — it may have been discharged already.`);
  }

  const mealWindow = findWindow(lower);
  const therapyName = findTherapy(lower, ctx.therapies);
  const mentionsDiet = DIET_WORDS.test(lower);

  const isDischarge = /\b(discharge|discharging|check\s*-?\s*out|release)\b|வெளியேற்ற|டிஸ்சார்ஜ்/i.test(lower);
  const isAdmit = /\b(admit|admission|register|enrol|enroll|new\s+patient)\b|அனுமதி/i.test(lower);
  const isCancel = /\b(cancel|stop|skip|remove|hold|delete)\b|ரத்து|நிறுத்து/i.test(lower);
  const isChange = /\b(change|update|switch|replace|modify|set)\b|மாற்று/i.test(lower);

  if (isDischarge) {
    const actions: CommandAction[] = [{ type: "discharge_patient", roomNumber }];
    return { actions, summary: summarizeActions(actions), warnings };
  }

  if (isAdmit) {
    const patientName = findPatientName(raw) ?? "New patient";
    const days = findDays(raw) ?? 5;
    const condition = findCondition(raw);
    const items = extractWindowItems(raw);

    const diets: Array<{ meal: MealWindow; label: string }> = [];
    const therapies: Array<{ name: string; window: MealWindow }> = [];

    for (const item of items) {
      const matched = findTherapy(item.text, ctx.therapies);
      if (matched) {
        therapies.push({ name: matched, window: item.window });
      } else {
        diets.push({ meal: item.window, label: cleanDietLabel(item.text) });
      }
    }

    if (therapies.length === 0 && therapyName) {
      therapies.push({ name: therapyName, window: mealWindow ?? "morning" });
    }

    const actions: CommandAction[] = [
      {
        type: "admit_patient",
        patientName,
        roomNumber,
        days,
        condition,
        diets,
        therapies,
      },
    ];

    if (diets.length === 0 && therapies.length === 0) {
      warnings.push("No diet or therapy was mentioned — only the admission will be created.");
    }

    return { actions, summary: summarizeActions(actions), warnings };
  }

  if (isCancel) {
    if (therapyName) {
      const actions: CommandAction[] = [
        { type: "cancel_therapy", roomNumber, therapyName, window: mealWindow },
      ];
      return { actions, summary: summarizeActions(actions), warnings };
    }

    if (mentionsDiet) {
      const actions: CommandAction[] = [{ type: "cancel_diet", roomNumber, meal: mealWindow }];
      return { actions, summary: summarizeActions(actions), warnings };
    }

    const actions: CommandAction[] = [
      { type: "cancel_therapy", roomNumber, window: mealWindow },
    ];
    if (!/\ball\b/i.test(lower)) {
      warnings.push("No therapy name was recognised — every therapy in that window will be cancelled.");
    }
    return { actions, summary: summarizeActions(actions), warnings };
  }

  if (isChange) {
    const newValue = findNewValue(raw);

    if (therapyName && !mentionsDiet) {
      const actions: CommandAction[] = [
        {
          type: "schedule_therapy",
          roomNumber,
          therapyName,
          window: mealWindow ?? "morning",
        },
      ];
      return { actions, summary: summarizeActions(actions), warnings };
    }

    if (!newValue) {
      return {
        actions: [],
        summary: "Tell me what the new diet should be — try “Change Room 101 morning diet to Bottle Gourd juice”.",
        warnings: ["No replacement value found."],
      };
    }

    const actions: CommandAction[] = [
      {
        type: "update_diet",
        roomNumber,
        meal: mealWindow ?? "morning",
        label: toTitleCase(newValue),
      },
    ];
    return { actions, summary: summarizeActions(actions), warnings };
  }

  return {
    actions: [],
    summary: "I can admit, discharge, or change diets and therapies. Try one of the sample commands.",
    warnings: ["Command intent not recognised."],
  };
}
