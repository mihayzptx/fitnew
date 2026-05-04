import { storageService } from "@/lib/storageService";
import type {
  AIMemoryRecord,
  DailyLogRecord,
  FoodEntryRecord,
  LoggedSetRecord,
  WeeklyCheckinRecord
} from "@/lib/types";

function startOfWindow(weeks = 4) {
  return new Date(Date.now() - weeks * 7 * 24 * 60 * 60 * 1000).toISOString();
}

async function recentFoodEntries(days = 7) {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  return (await storageService.listFoodEntries()).filter((entry) => entry.loggedAt >= cutoff);
}

export async function getLastFourWeeksMemory() {
  const cutoff = startOfWindow(4);
  return (await storageService.listAiMemory()).filter((entry) => entry.createdAt >= cutoff);
}

export async function appendExerciseHistoryMemory(input: {
  exerciseId: string;
  exerciseName: string;
  lastWeight: number;
  lastReps: number;
  lastRpe: number;
  trend: "increasing" | "stable" | "decreasing";
  sessionsLogged: number;
  personalBest: number;
  weekNumber: number;
}) {
  return storageService.appendAiMemory({
    type: "exercise_history",
    weekNumber: input.weekNumber,
    content: {
      exerciseId: input.exerciseId,
      exerciseName: input.exerciseName,
      lastWeight: input.lastWeight,
      lastReps: input.lastReps,
      lastRpe: input.lastRpe,
      trend: input.trend,
      sessionsLogged: input.sessionsLogged,
      personalBest: input.personalBest
    }
  });
}

export async function appendNutritionPatternMemory(weekNumber: number) {
  const logs = await storageService.listDailyLogs();
  const entries = await recentFoodEntries(7);
  const totals = logs.slice(-7).reduce(
    (acc, log) => {
      acc.kcal += log.totalKcal;
      acc.protein += log.totalProtein;
      acc.count += 1;
      return acc;
    },
    { kcal: 0, protein: 0, count: 0 }
  );

  const counts = new Map<string, number>();
  for (const entry of entries) {
    counts.set(entry.mealSlot, (counts.get(entry.mealSlot) ?? 0) + 1);
  }

  const mostLoggedFoods = entries
    .slice(-10)
    .map((entry) => entry.foodItemId)
    .filter((value, index, array) => array.indexOf(value) === index)
    .slice(0, 5);

  const weakMealSlot = [...counts.entries()].sort((a, b) => a[1] - b[1])[0]?.[0] ?? "beforeBed";

  return storageService.appendAiMemory({
    type: "nutrition_pattern",
    weekNumber,
    content: {
      avgProtein7d: totals.count ? Math.round(totals.protein / totals.count) : 0,
      avgKcal7d: totals.count ? Math.round(totals.kcal / totals.count) : 0,
      proteinTargetHitRate: 0,
      mostLoggedFoods,
      weakMealSlot
    }
  });
}

export async function appendWeeklySummaryMemory(summary: {
  weekNumber: number;
  avgWeight: number;
  weightTrend: "increasing" | "stable" | "decreasing";
  waistCm: number;
  workoutAdherence: number;
  nutritionAdherence: number;
  kneeAvg: number;
  backAvg: number;
  aiSummary: string;
}) {
  return storageService.appendAiMemory({
    type: "weekly_summary",
    weekNumber: summary.weekNumber,
    content: summary
  });
}

export async function appendInjuryNoteMemory(input: {
  weekNumber: number;
  kneeAvg?: number;
  backAvg?: number;
  notes: string;
}) {
  return storageService.appendAiMemory({
    type: "injury_note",
    weekNumber: input.weekNumber,
    content: input
  });
}

export async function buildMemoryPayload() {
  const memory = await getLastFourWeeksMemory();
  return memory.map((entry) => ({
    type: entry.type,
    weekNumber: entry.weekNumber,
    content: entry.content
  }));
}

export async function buildExerciseHistorySnapshot(
  exerciseId: string
): Promise<
  | {
      exerciseId: string;
      exerciseName: string;
      lastWeight: number;
      lastReps: number;
      lastRpe: number;
      trend: "increasing" | "stable" | "decreasing";
      sessionsLogged: number;
      personalBest: number;
    }
  | undefined
> {
  const sets = (await storageService.listLoggedSets()).filter((set) => set.exerciseId === exerciseId);
  const last = sets.at(-1);
  if (!last) {
    return undefined;
  }

  const weights = sets.map((set) => set.weightKg);
  const personalBest = Math.max(...weights);
  const trend =
    weights.length > 2 && weights.at(-1)! > weights.at(0)!
      ? "increasing"
      : weights.length > 2 && weights.at(-1)! < weights.at(0)!
        ? "decreasing"
        : "stable";

  return {
    exerciseId,
    exerciseName: exerciseId,
    lastWeight: last.weightKg,
    lastReps: last.reps,
    lastRpe: last.rpe,
    trend,
    sessionsLogged: sets.length,
    personalBest
  };
}

export async function buildDailyNutritionSnapshot(log: DailyLogRecord) {
  const entries = (await storageService.listFoodEntries()).filter((entry) => {
    const sameDay = entry.loggedAt.slice(0, 10) === log.date;
    return sameDay;
  });

  const counts = new Map<string, number>();
  for (const entry of entries) {
    counts.set(entry.foodItemId, (counts.get(entry.foodItemId) ?? 0) + 1);
  }

  return {
    avgProtein7d: log.totalProtein,
    avgKcal7d: log.totalKcal,
    proteinTargetHitRate: log.totalProtein >= 160 ? 1 : 0,
    mostLoggedFoods: [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([foodItemId]) => foodItemId),
    weakMealSlot: entries[0]?.mealSlot ?? "beforeBed"
  };
}

export async function buildWeeklySummarySnapshot(checkin: WeeklyCheckinRecord) {
  return {
    avgWeight: checkin.avgWeightKg ?? 0,
    weightTrend: "stable" as const,
    waistCm: checkin.waistCm ?? 0,
    workoutAdherence: checkin.workoutAdherence ?? 0,
    nutritionAdherence: checkin.nutritionAdherence ?? 0,
    kneeAvg: checkin.kneeAvg ?? 0,
    backAvg: checkin.backAvg ?? 0,
    aiSummary: checkin.aiSummary ?? ""
  };
}
