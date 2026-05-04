import { storageService } from "@/lib/storageService";
import type {
  DailyLogRecord,
  PhaseRecord,
  WorkoutSessionRecord
} from "@/lib/types";
import { isoToday, weeksBetween } from "@/lib/utils";

export function deriveProgramPhase(
  programStartDate: string,
  currentDate = new Date()
) {
  const weekNumber = weeksBetween(programStartDate, currentDate.toISOString()) + 1;
  const phase =
    weekNumber <= 4 ? "foundation" : weekNumber <= 7 ? "volume" : weekNumber <= 9 ? "intensification" : "deload";
  return { weekNumber, phase };
}

export function calculateMacroRemainder(
  targetProtein: number,
  consumedProtein: number,
  mealsLeft: number
) {
  const proteinFloor = 160;
  const remainingProtein = Math.max(proteinFloor, targetProtein) - consumedProtein;
  return {
    remainingProtein: Math.max(0, remainingProtein),
    mealsLeft,
    suggestedProteinPerMeal: mealsLeft > 0 ? Math.ceil(Math.max(0, remainingProtein) / mealsLeft) : 0
  };
}

export function detectStall(logs: DailyLogRecord[]) {
  const recent = logs.slice(-21);
  const firstWeek = recent.slice(0, 7);
  const lastWeek = recent.slice(-7);
  const average = (items: DailyLogRecord[]) =>
    items.length ? items.reduce((sum, item) => sum + item.totalKcal, 0) / items.length : 0;
  const trend = average(lastWeek) - average(firstWeek);
  return {
    isStalled: Math.abs(trend) < 75 && recent.length >= 14,
    trend
  };
}

export function calculatePainEscalation(sessions: WorkoutSessionRecord[]) {
  const recent = sessions.slice(-2);
  const avgKnee = recent.reduce((sum, session) => sum + (session.kneeDiscomfort ?? 0), 0) / Math.max(recent.length, 1);
  const avgBack = recent.reduce((sum, session) => sum + (session.backDiscomfort ?? 0), 0) / Math.max(recent.length, 1);
  const needsDeload = avgKnee > 6 || avgBack > 6;
  return { needsDeload, avgKnee, avgBack };
}

export async function applyDeloadIfNeeded(phases: PhaseRecord[]) {
  const today = isoToday();
  const current = phases.find((phase) => phase.name === "deload");
  if (!current) {
    return null;
  }
  if (current.weekStart > 10 || current.weekEnd < 10) {
    return current;
  }
  return storageService.upsertPhase({
    ...current,
    progressionRule: current.progressionRule
  });
}

export async function saveProgressionSuggestion(input: {
  exerciseId: string;
  sessionId: string;
  suggestedWeightKg: number;
  reason: string;
  flagType: "increase" | "maintain" | "decrease";
}) {
  return storageService.saveProgressionFlag({
    exerciseId: input.exerciseId,
    sessionId: input.sessionId,
    flagType: input.flagType,
    suggestedWeightKg: input.suggestedWeightKg,
    reason: input.reason,
    applied: false
  });
}
