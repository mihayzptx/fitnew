"use client";

import * as React from "react";
import Fuse from "fuse.js";
import {
  Bot,
  CornerDownLeft,
  RotateCcw,
  Sparkles,
  X
} from "lucide-react";
import { parseLogIntent } from "@/lib/anthropicService";
import { storageService } from "@/lib/storageService";
import type {
  DailyLogRecord,
  ExerciseRecord,
  FoodEntryRecord,
  FoodItemRecord,
  LoggedSetRecord,
  MealSlot,
  WorkoutSessionRecord
} from "@/lib/types";
import { cn, formatNumber, isoToday } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type UndoPayload =
  | { type: "body_weight"; before?: DailyLogRecord; after: DailyLogRecord }
  | { type: "water"; before?: DailyLogRecord; after: DailyLogRecord }
  | { type: "meal"; dailyLogId: string; entries: FoodEntryRecord[]; before?: DailyLogRecord }
  | {
      type: "workout_set";
      sessionId: string;
      set: LoggedSetRecord;
      beforeSession?: WorkoutSessionRecord;
    }
  | {
      type: "skip_session";
      sessionId: string;
      beforeSession?: WorkoutSessionRecord;
      session: WorkoutSessionRecord;
    }
  | { type: "pain_log"; sessionId?: string; beforeSession?: WorkoutSessionRecord }
  | { type: "unknown" };

const placeholders = [
  "Log anything...",
  "bench 80kg 3x10 RPE 7",
  "з'їв гречку 150г і курку 130г",
  "вага 94.2 сьогодні",
  "skipped today, knee hurts"
];

type ParsedDraft = {
  type: string;
  confidence: number;
  data: Record<string, unknown>;
  confirmationUk: string;
  confirmationEn: string;
};

async function loadCurrentContext() {
  const [user, dailyLogs, workoutSessions] = await Promise.all([
    storageService.getCurrentUser(),
    storageService.listDailyLogs(),
    storageService.listWorkoutSessions()
  ]);

  const today = isoToday();
  const todaysLog = dailyLogs.find((item) => item.date === today);
  const todaysSession = workoutSessions.find((item) => item.date === today && item.status !== "completed");

  return {
    user,
    todaysLog,
    todaysSession,
    dayType: todaysLog?.dayType ?? (todaysSession ? "training" : "rest")
  };
}

async function ensureDailyLog(dayType: "training" | "rest" | "cardio" = "rest") {
  const today = isoToday();
  const existing = (await storageService.listDailyLogs()).find((item) => item.date === today);
  if (existing) {
    return existing;
  }
  return storageService.createDailyLog({
    date: today,
    totalKcal: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
    waterMl: 0,
    dayType
  });
}

async function ensureWorkoutSession() {
  const today = isoToday();
  const sessions = await storageService.listWorkoutSessions();
  const existing = sessions.find((item) => item.date === today && item.status !== "completed");
  if (existing) {
    return existing;
  }

  const templates = await storageService.listWorkoutTemplates();
  const template = templates[0];
  if (!template) {
    throw new Error("No workout template available");
  }

  return storageService.createWorkoutSession({
    templateId: template.id,
    date: today,
    status: "partial",
    durationMinutes: 0,
    totalVolumeKg: 0,
    notes: ""
  });
}

async function resolveFoodItem(
  query: string,
  cache: FoodItemRecord[]
): Promise<FoodItemRecord | null> {
  const fuse = new Fuse(cache, {
    keys: ["name", "nameUk"],
    threshold: 0.35
  });
  const local = fuse.search(query)[0];
  if (local && local.score !== undefined && local.score <= 0.3) {
    return local.item;
  }

  try {
    const fallback = cache.find((item) => item.nameUk.toLowerCase() === query.toLowerCase());
    if (fallback) {
      return fallback;
    }
    return null;
  } catch {
    return null;
  }
}

async function resolveExercise(
  query: string,
  cache: ExerciseRecord[]
): Promise<ExerciseRecord | null> {
  const fuse = new Fuse(cache.filter((exercise) => !exercise.isForbidden), {
    keys: ["name", "nameUk"],
    threshold: 0.35
  });
  const local = fuse.search(query)[0];
  return local?.item ?? null;
}

async function getDefaultMealSlot() {
  const log = await ensureDailyLog();
  return log.dayType === "training" ? ("preWorkout" as MealSlot) : ("dinner" as MealSlot);
}

async function commitParsedDraft(rawInput: string, parsed: ParsedDraft): Promise<UndoPayload> {
  const type = parsed.type;
  if (type === "body_weight") {
    const before = await ensureDailyLog();
    const after = await storageService.updateDailyLog(before.id, {
      bodyWeightKg: Number(parsed.data.weightKg) || before.bodyWeightKg
    });
    await storageService.appendNlLog({
      rawInput,
      parsedType: type,
      parsedData: parsed.data,
      confidence: parsed.confidence,
      accepted: true
    });
    return { type: "body_weight", before, after };
  }

  if (type === "water") {
    const before = await ensureDailyLog();
    const after = await storageService.updateDailyLog(before.id, {
      waterMl: (before.waterMl ?? 0) + (Number(parsed.data.ml) || 0)
    });
    await storageService.appendNlLog({
      rawInput,
      parsedType: type,
      parsedData: parsed.data,
      confidence: parsed.confidence,
      accepted: true
    });
    return { type: "water", before, after };
  }

  if (type === "meal") {
    const dailyLog = await ensureDailyLog();
    const foods = (parsed.data.foods as Array<{ name: string; grams: number; mealSlot?: MealSlot }>) ?? [];
    const foodItems = await storageService.listFoodItems();
    const entries: FoodEntryRecord[] = [];
    let nextLog = dailyLog;

    for (const food of foods) {
      const resolved = (await resolveFoodItem(food.name, foodItems)) ?? foodItems[0];
      const mealSlot = food.mealSlot ?? (await getDefaultMealSlot());
      const entry = await storageService.addFoodEntry({
        dailyLogId: dailyLog.id,
        mealSlot,
        foodItemId: resolved.id,
        grams: food.grams || 100,
        isCheatMeal: false,
        source: "nl_parsed",
        loggedAt: new Date().toISOString()
      });
      entries.push(entry);
      const kcal = (resolved.caloriesPer100g * entry.grams) / 100;
      const protein = (resolved.proteinPer100g * entry.grams) / 100;
      const carbs = (resolved.carbsPer100g * entry.grams) / 100;
      const fat = (resolved.fatPer100g * entry.grams) / 100;
      nextLog = await storageService.updateDailyLog(dailyLog.id, {
        totalKcal: Math.round((nextLog.totalKcal ?? 0) + kcal),
        totalProtein: Math.round((nextLog.totalProtein ?? 0) + protein),
        totalCarbs: Math.round((nextLog.totalCarbs ?? 0) + carbs),
        totalFat: Math.round((nextLog.totalFat ?? 0) + fat)
      });
    }

    await storageService.appendNlLog({
      rawInput,
      parsedType: type,
      parsedData: parsed.data,
      confidence: parsed.confidence,
      accepted: true
    });
    return { type: "meal", dailyLogId: dailyLog.id, entries, before: dailyLog };
  }

  if (type === "workout_set") {
    const exercises = await storageService.listExercises();
    const sessions = await storageService.listWorkoutSessions();
    const session = await ensureWorkoutSession();
    const beforeSession = sessions.find((item) => item.id === session.id);
    const resolvedExercise = await resolveExercise(String(parsed.data.exerciseName ?? ""), exercises);
    const exerciseId = resolvedExercise?.id ?? exercises.find((exercise) => !exercise.isForbidden)?.id;
    if (!exerciseId) {
      throw new Error("No exercise available");
    }
    const existingSets = (await storageService.listLoggedSets()).filter((set) => set.sessionId === session.id);
    const setNumber = existingSets.length + 1;
    const set = await storageService.addLoggedSet({
      sessionId: session.id,
      exerciseId,
      setNumber,
      weightKg: Number(parsed.data.weightKg) || 0,
      reps: Number(parsed.data.reps) || 0,
      rpe: Number(parsed.data.rpe) || 0,
      completedAt: new Date().toISOString(),
      source: "nl_parsed"
    });
    const totalVolumeKg = existingSets.reduce((sum, item) => sum + item.weightKg * item.reps, 0) + set.weightKg * set.reps;
    await storageService.updateWorkoutSession(session.id, {
      status: "partial",
      totalVolumeKg,
      durationMinutes: session.durationMinutes ?? 0
    });
    await storageService.appendNlLog({
      rawInput,
      parsedType: type,
      parsedData: parsed.data,
      confidence: parsed.confidence,
      accepted: true
    });
    return { type: "workout_set", sessionId: session.id, set, beforeSession };
  }

  if (type === "skip_session") {
    const session = await ensureWorkoutSession();
    const beforeSession = (await storageService.listWorkoutSessions()).find((item) => item.id === session.id);
    const updated = await storageService.updateWorkoutSession(session.id, {
      status: "skipped",
      skipReason: String(parsed.data.reason ?? "Skipped"),
      skipNote: String(parsed.data.notes ?? "")
    });
    await storageService.appendNlLog({
      rawInput,
      parsedType: type,
      parsedData: parsed.data,
      confidence: parsed.confidence,
      accepted: true
    });
    return { type: "skip_session", sessionId: session.id, beforeSession, session: updated };
  }

  if (type === "pain_log") {
    const session = await ensureWorkoutSession();
    const beforeSession = (await storageService.listWorkoutSessions()).find((item) => item.id === session.id);
    const updated = await storageService.updateWorkoutSession(session.id, {
      kneeDiscomfort: Number(parsed.data.kneeScore) || beforeSession?.kneeDiscomfort,
      backDiscomfort: Number(parsed.data.backScore) || beforeSession?.backDiscomfort
    });
    await storageService.appendNlLog({
      rawInput,
      parsedType: type,
      parsedData: parsed.data,
      confidence: parsed.confidence,
      accepted: true
    });
    return { type: "pain_log", sessionId: session.id, beforeSession: updated };
  }

  await storageService.appendNlLog({
    rawInput,
    parsedType: "unknown",
    parsedData: parsed.data,
    confidence: parsed.confidence,
    accepted: false
  });
  return { type: "unknown" };
}

async function undoCommitted(payload: UndoPayload) {
  if (payload.type === "body_weight" && payload.before) {
    await storageService.updateDailyLog(payload.after.id, payload.before);
    return;
  }
  if (payload.type === "water" && payload.before) {
    await storageService.updateDailyLog(payload.after.id, payload.before);
    return;
  }
  if (payload.type === "meal") {
    for (const entry of payload.entries) {
      await storageService.deleteFoodEntry(entry.id);
    }
    if (payload.before) {
      await storageService.updateDailyLog(payload.dailyLogId, payload.before);
    }
    return;
  }
  if (payload.type === "workout_set") {
    await storageService.deleteLoggedSet(payload.set.id);
    if (payload.beforeSession) {
      await storageService.updateWorkoutSession(payload.sessionId, payload.beforeSession);
    }
    return;
  }
  if (payload.type === "skip_session") {
    if (payload.beforeSession) {
      await storageService.updateWorkoutSession(payload.sessionId, payload.beforeSession);
    }
    return;
  }
  if (payload.type === "pain_log" && payload.beforeSession) {
    await storageService.updateWorkoutSession(payload.sessionId ?? payload.beforeSession.id, payload.beforeSession);
  }
}

export function NLLogBar() {
  const [input, setInput] = React.useState("");
  const [placeholderIndex, setPlaceholderIndex] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [undoPayload, setUndoPayload] = React.useState<UndoPayload | null>(null);
  const [undoDeadline, setUndoDeadline] = React.useState<number | null>(null);
  const [review, setReview] = React.useState<ParsedDraft | null>(null);
  const [reviewRaw, setReviewRaw] = React.useState("");

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setPlaceholderIndex((value) => (value + 1) % placeholders.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  React.useEffect(() => {
    if (!undoDeadline) {
      return;
    }
    const timer = window.setInterval(() => {
      if (Date.now() > undoDeadline) {
        setUndoPayload(null);
        setUndoDeadline(null);
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [undoDeadline]);

  const isReviewing = Boolean(review);

  async function handleCommit(draft: ParsedDraft, rawText = reviewRaw || input) {
    setBusy(true);
    try {
      const payload = await commitParsedDraft(rawText, draft);
      setUndoPayload(payload);
      setUndoDeadline(Date.now() + 8000);
      setFeedback(draft.confirmationUk || draft.confirmationEn);
      setInput("");
      setReview(null);
      setReviewRaw("");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not save log");
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    const rawText = input.trim();
    if (!rawText || busy) {
      return;
    }
    setBusy(true);
    try {
      const context = await loadCurrentContext();
      const parsed = await parseLogIntent(rawText, {
        name: context.user?.name,
        weekNumber: context.user?.currentPhaseWeek ?? 0,
        phase: "foundation",
        phaseRpeRange: "6-7",
        dayType: context.dayType,
        sessionName: context.todaysSession?.templateId ?? null,
        currentWeightKg: context.user?.weightKg,
        injuryFlags: context.user?.injuryFlags
      });
      if (parsed.type === "unknown" || parsed.confidence < 0.5) {
        setReview(parsed);
        setReviewRaw(rawText);
        setFeedback("Review the parsed log before saving.");
        setBusy(false);
        return;
      }
      await handleCommit(parsed, rawText);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Failed to parse log");
    } finally {
      setBusy(false);
    }
  }

  async function handleUndo() {
    if (!undoPayload) {
      return;
    }
    await undoCommitted(undoPayload);
    setUndoPayload(null);
    setUndoDeadline(null);
    setFeedback("Last action undone.");
  }

  return (
    <div className="fixed inset-x-0 bottom-20 z-40 mx-auto w-full max-w-md px-3">
      <div className="rounded-[1.75rem] border border-border bg-surface/95 p-2 shadow-soft backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ai/10 text-ai">
            <Sparkles size={18} />
          </div>
          <div className="flex-1">
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void submit();
                }
              }}
              placeholder={placeholders[placeholderIndex]}
              className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            />
          </div>
          <Button size="sm" onClick={() => void submit()} disabled={busy || !input.trim()}>
            <CornerDownLeft size={16} />
          </Button>
        </div>
        {(feedback || undoPayload || isReviewing) && (
          <div className="mt-2 rounded-2xl border border-border bg-black/5 p-3 text-xs dark:bg-white/5">
            {feedback && <p className="mb-2 text-muted">{feedback}</p>}
            {undoPayload && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-text">
                  Saved. Undo available for {Math.max(0, Math.ceil(((undoDeadline ?? 0) - Date.now()) / 1000))}s
                </span>
                <Button size="sm" variant="secondary" onClick={() => void handleUndo()}>
                  <RotateCcw size={14} />
                  Undo
                </Button>
              </div>
            )}
            {isReviewing && review && (
              <div className="space-y-2">
                <div className="rounded-2xl border border-ai/20 bg-ai/10 p-2 text-ai">
                  Parsed: {review.type} ({formatNumber(review.confidence * 100, 0)}%)
                </div>
                <pre className="max-h-40 overflow-auto rounded-2xl border border-border bg-surface p-2 text-[11px] text-muted">
                  {JSON.stringify(review.data, null, 2)}
                </pre>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => void handleCommit(review, reviewRaw)}>
                    <Bot size={14} />
                    Save
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => { setReview(null); setReviewRaw(""); }}>
                    <X size={14} />
                    Edit
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
