import Dexie, { type Table } from "dexie";
import type {
  AIMemoryRecord,
  DailyLogRecord,
  ExerciseRecord,
  FoodEntryRecord,
  FoodItemRecord,
  LoggedSetRecord,
  MealTemplateRecord,
  NLLogRecord,
  PhaseRecord,
  ProgressionFlagRecord,
  SettingRecord,
  UserRecord,
  WeeklyCheckinRecord,
  WorkoutSessionRecord,
  WorkoutTemplateRecord
} from "@/lib/types";

class FitplanDatabase extends Dexie {
  users!: Table<UserRecord, string>;
  phases!: Table<PhaseRecord, string>;
  exercises!: Table<ExerciseRecord, string>;
  workoutTemplates!: Table<WorkoutTemplateRecord, string>;
  workoutSessions!: Table<WorkoutSessionRecord, string>;
  loggedSets!: Table<LoggedSetRecord, string>;
  foodItems!: Table<FoodItemRecord, string>;
  foodEntries!: Table<FoodEntryRecord, string>;
  dailyLogs!: Table<DailyLogRecord, string>;
  mealTemplates!: Table<MealTemplateRecord, string>;
  weeklyCheckins!: Table<WeeklyCheckinRecord, string>;
  progressionFlags!: Table<ProgressionFlagRecord, string>;
  aiMemory!: Table<AIMemoryRecord, string>;
  nlLogs!: Table<NLLogRecord, string>;
  settings!: Table<SettingRecord, string>;

  constructor() {
    super("fitplan");
    this.version(1).stores({
      users: "id, name, programStartDate, currentPhaseWeek, createdAt, updatedAt",
      phases: "id, name, weekStart, weekEnd, createdAt, updatedAt",
      exercises:
        "id, name, nameUk, isCustom, source, injurySafe, isForbidden, createdAt, updatedAt",
      workoutTemplates: "id, name, type, createdAt, updatedAt",
      workoutSessions:
        "id, templateId, date, status, createdAt, updatedAt, kneeDiscomfort, backDiscomfort",
      loggedSets:
        "id, sessionId, exerciseId, setNumber, completedAt, source, createdAt",
      foodItems: "id, name, nameUk, barcode, category, source, createdAt",
      foodEntries:
        "id, dailyLogId, mealSlot, foodItemId, source, loggedAt, createdAt",
      dailyLogs: "id, date, dayType, createdAt, updatedAt",
      mealTemplates: "id, name, mealSlot, isCustom, createdAt, updatedAt",
      weeklyCheckins: "id, weekNumber, date, createdAt, updatedAt",
      progressionFlags:
        "id, exerciseId, sessionId, flagType, applied, createdAt, updatedAt",
      aiMemory: "id, type, weekNumber, createdAt, updatedAt",
      nlLogs: "id, parsedType, accepted, createdAt",
      settings: "id, key, createdAt, updatedAt"
    });
  }
}

export const db = new FitplanDatabase();
export const schemaVersion = 1;
