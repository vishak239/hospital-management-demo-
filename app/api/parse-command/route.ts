import { NextResponse } from "next/server";
import { parseCommandLocally } from "@/lib/command-parser";
import {
  normalizeActions,
  summarizeActions,
  type CommandContext,
  type ParsedCommand,
} from "@/lib/commands";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL = "gemini-2.5-flash";
const TIMEOUT_MS = 12_000;

const SYSTEM_PROMPT = `You are the command parser for Sattva, a naturopathy hospital operations console.
Convert one staff command (English or Tamil) into a JSON object of hospital actions.
Reply with JSON only — no prose, no markdown fences.

Output shape:
{
  "actions": [
    { "type": "admit_patient", "patientName": "Arjun", "roomNumber": "105", "days": 5, "condition": "Diabetes",
      "diets": [{ "meal": "morning", "label": "Ash gourd juice" }],
      "therapies": [{ "name": "Steam Bath", "window": "evening" }] },
    { "type": "update_diet", "roomNumber": "101", "meal": "morning", "label": "Bottle gourd juice" },
    { "type": "cancel_diet", "roomNumber": "102", "meal": "evening" },
    { "type": "schedule_therapy", "roomNumber": "103", "therapyName": "Mud Bath", "window": "morning", "time": "10:30" },
    { "type": "cancel_therapy", "roomNumber": "102", "therapyName": "Steam Bath", "window": "evening" },
    { "type": "discharge_patient", "roomNumber": "101" }
  ]
}

Rules:
- "meal" and "window" must be one of: morning, afternoon, evening.
- A command may join several changes with "and" — return one action per change, in order.
- When the command names a clock time (e.g. "10:30 AM"), set "time" as 24-hour "HH:MM" on the
  schedule_therapy action and pick the matching window (before 12:00 morning, before 16:00
  afternoon, otherwise evening).
- Use only rooms and therapies from the lists provided by the user message.
- Keep patient names and diet labels in title case, and never invent a room number.
- Admit actions must include every diet item and therapy mentioned in the command.
- A command can produce several actions, but never invent extra work.
- If nothing actionable is present, return {"actions": []}.`;

interface RequestBody {
  text?: unknown;
  rooms?: unknown;
  therapies?: unknown;
  today?: unknown;
}

function readContext(body: RequestBody): CommandContext {
  const rooms = Array.isArray(body.rooms)
    ? body.rooms.flatMap((room) => {
        if (!room || typeof room !== "object") return [];
        const entry = room as Record<string, unknown>;
        const number = typeof entry.number === "string" ? entry.number : "";
        const name = typeof entry.name === "string" ? entry.name : "";
        return number ? [{ number, name }] : [];
      })
    : [];

  const therapies = Array.isArray(body.therapies)
    ? body.therapies.filter((item): item is string => typeof item === "string")
    : [];

  const today =
    typeof body.today === "string" && body.today
      ? body.today
      : new Date().toISOString().slice(0, 10);

  return { rooms, therapies, today };
}

function extractJson(text: string): unknown {
  const cleaned = text
    .replace(/^\s*```(?:json)?/i, "")
    .replace(/```\s*$/, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

async function parseWithGemini(
  text: string,
  ctx: CommandContext,
  apiKey: string,
): Promise<ParsedCommand | null> {
  const userPrompt = [
    `Today: ${ctx.today}`,
    `Rooms: ${ctx.rooms.map((room) => `${room.number} (${room.name})`).join(", ")}`,
    `Therapies: ${ctx.therapies.join(", ")}`,
    `Command: "${text}"`,
  ].join("\n");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
          maxOutputTokens: 1024,
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );

  if (!response.ok) {
    throw new Error(`Gemini responded ${response.status}`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const rawText = payload.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!rawText) return null;

  const parsed = extractJson(rawText) as { actions?: unknown } | unknown[] | null;
  const candidateActions = Array.isArray(parsed) ? parsed : parsed?.actions;
  const actions = normalizeActions(candidateActions);

  if (actions.length === 0) return null;

  return { source: "gemini", actions, summary: summarizeActions(actions), warnings: [] };
}

export async function POST(request: Request) {
  let body: RequestBody;

  try {
    body = (await request.json()) as RequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) {
    return NextResponse.json({ error: "Command text is required." }, { status: 400 });
  }

  const ctx = readContext(body);
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const result = await parseWithGemini(text, ctx, apiKey);
      if (result) return NextResponse.json(result);
    } catch (error) {
      console.warn("[parse-command] Gemini unavailable, using fallback:", error);
    }
  }

  const fallback = parseCommandLocally(text, ctx);
  const payload: ParsedCommand = { source: "fallback", ...fallback };
  return NextResponse.json(payload);
}
