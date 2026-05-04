import { buildMemoryPayload } from "@/lib/aiMemory";
import { storageService } from "@/lib/storageService";
import type { DayType } from "@/lib/types";

export const ANTHROPIC_MODEL = "claude-sonnet-4-20250514";
export const ANTHROPIC_MAX_TOKENS = 1000;
const PROXY_API_URL = "/api/anthropic";

export interface CoachContext {
  name?: string;
  weekNumber?: number;
  phase?: string;
  phaseRpeRange?: string;
  dayType?: DayType;
  sessionName?: string | null;
  currentWeightKg?: number;
  weightAvg7dKg?: number;
  weightTrend?: "increasing" | "stable" | "decreasing";
  caloriesSoFar?: number;
  calorieTarget?: number;
  proteinSoFar?: number;
  proteinTarget?: number;
  injuryFlags?: string[];
}

export interface ParsedLogIntent {
  type:
    | "workout_set"
    | "meal"
    | "body_weight"
    | "skip_session"
    | "pain_log"
    | "water"
    | "unknown";
  confidence: number;
  data: Record<string, unknown>;
  confirmationUk: string;
  confirmationEn: string;
}

async function getApiKey() {
  return ((await storageService.getSetting<string>("anthropicApiKey")) ?? "").trim();
}

async function callAnthropicWithKey(apiKey: string, prompt: string, userText: string) {
  const response = await fetch(PROXY_API_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify({
      apiKey,
      model: ANTHROPIC_MODEL,
      max_tokens: ANTHROPIC_MAX_TOKENS,
      system: prompt,
      messages: [{ role: "user", content: userText }]
    })
  });

  if (!response.ok) {
    throw new Error(`Anthropic request failed: ${response.status}`);
  }

  return (await response.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };
}

export async function buildSystemPrompt(context: CoachContext) {
  const memory = await buildMemoryPayload();
  return [
    "You are an embedded AI coach inside a fitness app. You have persistent memory of this user's history.",
    "",
    "CURRENT USER STATE:",
    `- Name: ${context.name ?? "Unknown"}, Week ${context.weekNumber ?? 0} of 10, Phase: ${context.phase ?? "foundation"}, RPE target: ${context.phaseRpeRange ?? "6-7"}`,
    `- Today: ${context.dayType ?? "rest"}, Session: ${context.sessionName ?? "null"}`,
    `- Current weight: ${context.currentWeightKg ?? 0} kg, 7-day avg: ${context.weightAvg7dKg ?? 0} kg, trend: ${context.weightTrend ?? "stable"}`,
    `- Today macros so far: ${context.caloriesSoFar ?? 0}/${context.calorieTarget ?? 0}, protein ${context.proteinSoFar ?? 0}/${context.proteinTarget ?? 0}g`,
    `- Injury flags: ${(context.injuryFlags ?? []).join(", ") || "none"}`,
    "",
    "MEMORY (last 4 weeks):",
    JSON.stringify(memory),
    "",
    "HARD RULES:",
    "- Never suggest: barbell squat, barbell deadlift from floor, box jumps, running, Bulgarian split squat.",
    "- Never recommend protein below 160g.",
    "- Flag knee or back pain above 4/10 immediately.",
    "- Be specific. Give numbers. No filler.",
    "- Match user language (Ukrainian or English)."
  ].join("\n");
}

async function callAnthropic(prompt: string, userText: string) {
  const apiKey = await getApiKey();
  if (!apiKey) {
    throw new Error("Anthropic API key not configured");
  }
  return callAnthropicWithKey(apiKey, prompt, userText);
}

function fallbackParseLogIntent(input: string): ParsedLogIntent {
  const normalized = input.toLowerCase();

  if (/(вага|weight)/.test(normalized)) {
    const weight = Number(normalized.match(/(\d+(?:[.,]\d+)?)/)?.[1]?.replace(",", ".")) || 0;
    return {
      type: "body_weight",
      confidence: weight > 0 ? 0.72 : 0.35,
      data: { weightKg: weight },
      confirmationUk: `Збережено вагу ${weight} кг.`,
      confirmationEn: `Saved body weight ${weight} kg.`
    };
  }

  if (/(кг|kg|x\d+|\d+\s*x\s*\d+)/.test(normalized)) {
    return {
      type: "workout_set",
      confidence: 0.68,
      data: {
        exerciseName: "Unknown exercise",
        weightKg: Number(normalized.match(/(\d+(?:[.,]\d+)?)(?=\s*kg|\s*кг)/)?.[1]?.replace(",", ".")) || 0,
        sets: Number(normalized.match(/(\d+)\s*x/)?.[1]) || 1,
        reps: Number(normalized.match(/x\s*(\d+)/)?.[1]) || 0,
        rpe: Number(normalized.match(/rpe\s*(\d+)/)?.[1]) || 0,
        notes: input
      },
      confirmationUk: "Тренувальний сет збережено.",
      confirmationEn: "Workout set saved."
    };
  }

  if (/(water|вода|ml|мл)/.test(normalized)) {
    const ml = Number(normalized.match(/(\d+)/)?.[1]) || 0;
    return {
      type: "water",
      confidence: ml > 0 ? 0.7 : 0.4,
      data: { ml },
      confirmationUk: `Додано ${ml} мл води.`,
      confirmationEn: `Added ${ml} ml of water.`
    };
  }

  if (/(skip|skipped|пропуст|не пішов|pain|болить|боля)/.test(normalized)) {
    return {
      type: "skip_session",
      confidence: 0.6,
      data: { reason: input, notes: input },
      confirmationUk: "Пропуск сесії зафіксовано.",
      confirmationEn: "Session skip logged."
    };
  }

  if (/(їв|їв|ївся|з'їв|з'їла|meal|protein|гречк|курк|яйц|рис|rice|chicken|egg)/.test(normalized)) {
    return {
      type: "meal",
      confidence: 0.6,
      data: {
        foods: [{ name: input, grams: 100, mealSlot: "breakfast" }]
      },
      confirmationUk: "Прийом їжі розпізнано.",
      confirmationEn: "Meal recognized."
    };
  }

  return {
    type: "unknown",
    confidence: 0.2,
    data: {},
    confirmationUk: "Не вдалося зрозуміти запис.",
    confirmationEn: "Could not parse the entry."
  };
}

export async function parseLogIntent(input: string, context: CoachContext): Promise<ParsedLogIntent> {
  const prompt = [
    "Parse this fitness log entry. Return ONLY valid JSON, no other text.",
    "",
    `Input: "${input}"`,
    "",
    `User context: Week ${context.weekNumber ?? 0}, today is ${context.dayType ?? "rest"}, current session: ${context.sessionName ?? null}`,
    "",
    "Return:",
    '{',
    '  "type": "workout_set" | "meal" | "body_weight" | "skip_session" | "pain_log" | "water" | "unknown",',
    '  "confidence": 0.0-1.0,',
    '  "data": {',
    '    // workout_set: { exerciseName, weightKg, sets, reps, rpe, notes }',
    '    // meal: { foods: [{ name, grams, mealSlot }] }',
    '    // body_weight: { weightKg }',
    '    // skip_session: { reason, notes }',
    '    // pain_log: { kneeScore, backScore }',
    '    // water: { ml }',
    "  },",
    '  "confirmationUk": "Ukrainian confirmation text",',
    '  "confirmationEn": "English confirmation text"',
    "}"
  ].join("\n");

  try {
    const response = await callAnthropic(await buildSystemPrompt(context), prompt);
    const text = response.content?.find((part) => part.type === "text")?.text?.trim();
    if (!text) {
      return fallbackParseLogIntent(input);
    }
    const parsed = JSON.parse(text) as ParsedLogIntent;
    if (
      !parsed ||
      typeof parsed.type !== "string" ||
      typeof parsed.confidence !== "number" ||
      typeof parsed.confirmationUk !== "string" ||
      typeof parsed.confirmationEn !== "string"
    ) {
      return fallbackParseLogIntent(input);
    }
    return parsed;
  } catch {
    return fallbackParseLogIntent(input);
  }
}

export async function generatePainSwapSuggestion(promptText: string) {
  try {
    const response = await callAnthropic(
      await buildSystemPrompt({}),
      `Suggest a safer substitute for this workout pain context: ${promptText}`
    );
    return response.content?.find((part) => part.type === "text")?.text?.trim() ?? "";
  } catch {
    return "";
  }
}

export async function generateWeeklySummary(promptText: string) {
  try {
    const response = await callAnthropic(
      await buildSystemPrompt({}),
      `Write a concise plain-language weekly check-in summary for this context: ${promptText}`
    );
    return response.content?.find((part) => part.type === "text")?.text?.trim() ?? "";
  } catch {
    return "";
  }
}

export async function validateAnthropicApiKey(apiKey: string) {
  try {
    const response = await callAnthropicWithKey(
      apiKey,
      "You are a validation assistant. Return only the word OK.",
      "OK"
    );
    return Boolean(response.content?.length);
  } catch {
    return false;
  }
}
