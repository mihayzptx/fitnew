import { db, schemaVersion } from "@/lib/db";
import type {
  AIMemoryRecord,
  AppExport,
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

export class StorageError extends Error {
  constructor(
    message: string,
    public readonly operation: string,
    public readonly cause?: unknown
  ) {
    super(message);
    this.name = "StorageError";
  }
}

const HEALTHCHECK_KEY = "__storage_healthcheck__";

async function ensureDbReady() {
  if (!db.isOpen()) {
    await db.open();
  }
}

async function run<T>(operation: string, fn: () => Promise<T>): Promise<T> {
  try {
    await ensureDbReady();
    return await fn();
  } catch (cause) {
    if (cause instanceof StorageError) {
      throw cause;
    }
    throw new StorageError(`Storage operation failed: ${operation}`, operation, cause);
  }
}

function timestamp() {
  return new Date().toISOString();
}

function withIds<T extends object>(
  value: T & { id?: string; createdAt?: string; updatedAt?: string }
) {
  const now = timestamp();
  return {
    ...value,
    id: value.id ?? crypto.randomUUID(),
    createdAt: value.createdAt ?? now,
    updatedAt: now
  } as T & { id: string; createdAt: string; updatedAt: string };
}

export const storageService = {
  async ensureReady() {
    return run("ensureReady", async () => {
      await ensureDbReady();
      return { schemaVersion, tables: db.tables.map((table) => table.name) };
    });
  },

  async healthCheck() {
    return run("healthCheck", async () => {
      await db.transaction("rw", db.settings, async () => {
        const value = {
          id: crypto.randomUUID(),
          key: HEALTHCHECK_KEY,
          value: { ok: true, at: timestamp() },
          createdAt: timestamp(),
          updatedAt: timestamp()
        };
        await db.settings.put(value);
        const temp = await db.settings.where("key").equals(HEALTHCHECK_KEY).first();
        if (temp?.id) {
          await db.settings.delete(temp.id);
        }
      });
      return true;
    });
  },

  async getSettings() {
    return run("getSettings", async () => db.settings.toArray());
  },

  async getSetting<T = unknown>(key: string) {
    return run("getSetting", async () => {
      const record = await db.settings.where("key").equals(key).first();
      return (record?.value as T | undefined) ?? undefined;
    });
  },

  async setSetting(key: string, value: unknown) {
    return run("setSetting", async () => {
      const record = withIds({ key, value });
      await db.settings.put(record);
      return record;
    });
  },

  async deleteSetting(key: string) {
    return run("deleteSetting", async () => {
      const record = await db.settings.where("key").equals(key).first();
      if (record?.id) {
        await db.settings.delete(record.id);
      }
    });
  },

  async getCurrentUser() {
    return run("getCurrentUser", async () => db.users.orderBy("createdAt").last());
  },

  async saveUser(user: Omit<UserRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }) {
    return run("saveUser", async () => {
      const record = withIds(user);
      await db.users.put(record);
      return record;
    });
  },

  async listPhases() {
    return run("listPhases", async () => db.phases.toArray());
  },

  async upsertPhase(phase: Omit<PhaseRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }) {
    return run("upsertPhase", async () => {
      const record = withIds(phase);
      await db.phases.put(record);
      return record;
    });
  },

  async listExercises() {
    return run("listExercises", async () => db.exercises.toArray());
  },

  async upsertExercise(
    exercise: Omit<ExerciseRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ) {
    return run("upsertExercise", async () => {
      const record = withIds(exercise);
      await db.exercises.put(record);
      return record;
    });
  },

  async bulkPutExercises(exercises: Array<ExerciseRecord | Omit<ExerciseRecord, "id" | "createdAt" | "updatedAt">>) {
    return run("bulkPutExercises", async () => {
      const records = exercises.map((exercise) => withIds(exercise));
      await db.exercises.bulkPut(records);
      return records;
    });
  },

  async listWorkoutTemplates() {
    return run("listWorkoutTemplates", async () => db.workoutTemplates.toArray());
  },

  async upsertWorkoutTemplate(
    template: Omit<WorkoutTemplateRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ) {
    return run("upsertWorkoutTemplate", async () => {
      const record = withIds(template);
      await db.workoutTemplates.put(record);
      return record;
    });
  },

  async createWorkoutSession(
    session: Omit<WorkoutSessionRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ) {
    return run("createWorkoutSession", async () => {
      const record = withIds(session);
      await db.workoutSessions.put(record);
      return record;
    });
  },

  async updateWorkoutSession(
    id: string,
    updates: Partial<WorkoutSessionRecord>
  ) {
    return run("updateWorkoutSession", async () => {
      const current = await db.workoutSessions.get(id);
      if (!current) {
        throw new StorageError("Workout session not found", "updateWorkoutSession");
      }
      const record = { ...current, ...updates, id, updatedAt: timestamp() };
      await db.workoutSessions.put(record);
      return record;
    });
  },

  async listWorkoutSessions() {
    return run("listWorkoutSessions", async () => db.workoutSessions.toArray());
  },

  async addLoggedSet(
    set: Omit<LoggedSetRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ) {
    return run("addLoggedSet", async () => {
      const record = withIds(set);
      await db.loggedSets.put(record);
      return record;
    });
  },

  async listLoggedSets() {
    return run("listLoggedSets", async () => db.loggedSets.toArray());
  },

  async deleteLoggedSet(id: string) {
    return run("deleteLoggedSet", async () => {
      await db.loggedSets.delete(id);
    });
  },

  async listFoodItems() {
    return run("listFoodItems", async () => db.foodItems.toArray());
  },

  async deleteFoodItem(id: string) {
    return run("deleteFoodItem", async () => {
      await db.foodItems.delete(id);
    });
  },

  async upsertFoodItem(
    item: Omit<FoodItemRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ) {
    return run("upsertFoodItem", async () => {
      const record = withIds(item);
      await db.foodItems.put(record);
      return record;
    });
  },

  async bulkPutFoodItems(items: Array<FoodItemRecord | Omit<FoodItemRecord, "id" | "createdAt" | "updatedAt">>) {
    return run("bulkPutFoodItems", async () => {
      const records = items.map((item) => withIds(item));
      await db.foodItems.bulkPut(records);
      return records;
    });
  },

  async createDailyLog(
    log: Omit<DailyLogRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ) {
    return run("createDailyLog", async () => {
      const record = withIds(log);
      await db.dailyLogs.put(record);
      return record;
    });
  },

  async updateDailyLog(id: string, updates: Partial<DailyLogRecord>) {
    return run("updateDailyLog", async () => {
      const current = await db.dailyLogs.get(id);
      if (!current) {
        throw new StorageError("Daily log not found", "updateDailyLog");
      }
      const record = { ...current, ...updates, id, updatedAt: timestamp() };
      await db.dailyLogs.put(record);
      return record;
    });
  },

  async listDailyLogs() {
    return run("listDailyLogs", async () => db.dailyLogs.toArray());
  },

  async deleteDailyLog(id: string) {
    return run("deleteDailyLog", async () => {
      await db.dailyLogs.delete(id);
    });
  },

  async addFoodEntry(
    entry: Omit<FoodEntryRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ) {
    return run("addFoodEntry", async () => {
      const record = withIds(entry);
      await db.foodEntries.put(record);
      return record;
    });
  },

  async listFoodEntries() {
    return run("listFoodEntries", async () => db.foodEntries.toArray());
  },

  async deleteFoodEntry(id: string) {
    return run("deleteFoodEntry", async () => {
      await db.foodEntries.delete(id);
    });
  },

  async saveMealTemplate(
    template: Omit<MealTemplateRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ) {
    return run("saveMealTemplate", async () => {
      const record = withIds(template);
      await db.mealTemplates.put(record);
      return record;
    });
  },

  async listMealTemplates() {
    return run("listMealTemplates", async () => db.mealTemplates.toArray());
  },

  async saveWeeklyCheckin(
    checkin: Omit<WeeklyCheckinRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ) {
    return run("saveWeeklyCheckin", async () => {
      const record = withIds(checkin);
      await db.weeklyCheckins.put(record);
      return record;
    });
  },

  async listWeeklyCheckins() {
    return run("listWeeklyCheckins", async () => db.weeklyCheckins.toArray());
  },

  async deleteWeeklyCheckin(id: string) {
    return run("deleteWeeklyCheckin", async () => {
      await db.weeklyCheckins.delete(id);
    });
  },

  async saveProgressionFlag(
    flag: Omit<ProgressionFlagRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ) {
    return run("saveProgressionFlag", async () => {
      const record = withIds(flag);
      await db.progressionFlags.put(record);
      return record;
    });
  },

  async listProgressionFlags() {
    return run("listProgressionFlags", async () => db.progressionFlags.toArray());
  },

  async deleteProgressionFlag(id: string) {
    return run("deleteProgressionFlag", async () => {
      await db.progressionFlags.delete(id);
    });
  },

  async appendAiMemory(
    memory: Omit<AIMemoryRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ) {
    return run("appendAiMemory", async () => {
      const record = withIds(memory);
      await db.aiMemory.put(record);
      return record;
    });
  },

  async listAiMemory() {
    return run("listAiMemory", async () => db.aiMemory.toArray());
  },

  async deleteAiMemory(id: string) {
    return run("deleteAiMemory", async () => {
      await db.aiMemory.delete(id);
    });
  },

  async appendNlLog(
    log: Omit<NLLogRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }
  ) {
    return run("appendNlLog", async () => {
      const record = withIds(log);
      await db.nlLogs.put(record);
      return record;
    });
  },

  async listNlLogs(limit = 20) {
    return run("listNlLogs", async () =>
      db.nlLogs.orderBy("createdAt").reverse().limit(limit).toArray()
    );
  },

  async deleteNlLog(id: string) {
    return run("deleteNlLog", async () => {
      await db.nlLogs.delete(id);
    });
  },

  async exportAllData(): Promise<AppExport> {
    return run("exportAllData", async () => ({
      schemaVersion,
      users: await db.users.toArray(),
      phases: await db.phases.toArray(),
      exercises: await db.exercises.toArray(),
      workoutTemplates: await db.workoutTemplates.toArray(),
      workoutSessions: await db.workoutSessions.toArray(),
      loggedSets: await db.loggedSets.toArray(),
      foodItems: await db.foodItems.toArray(),
      foodEntries: await db.foodEntries.toArray(),
      dailyLogs: await db.dailyLogs.toArray(),
      mealTemplates: await db.mealTemplates.toArray(),
      weeklyCheckins: await db.weeklyCheckins.toArray(),
      progressionFlags: await db.progressionFlags.toArray(),
      aiMemory: await db.aiMemory.toArray(),
      nlLogs: await db.nlLogs.toArray(),
      settings: await db.settings.toArray()
    }));
  },

  async importAllData(payload: AppExport) {
    return run("importAllData", async () => {
      await db.transaction("rw", db.tables, async () => {
        await Promise.all(
          db.tables.map((table) => {
            if (table.name === "settings") {
              return table.clear();
            }
            return table.clear();
          })
        );
        await db.users.bulkPut(payload.users);
        await db.phases.bulkPut(payload.phases);
        await db.exercises.bulkPut(payload.exercises);
        await db.workoutTemplates.bulkPut(payload.workoutTemplates);
        await db.workoutSessions.bulkPut(payload.workoutSessions);
        await db.loggedSets.bulkPut(payload.loggedSets);
        await db.foodItems.bulkPut(payload.foodItems);
        await db.foodEntries.bulkPut(payload.foodEntries);
        await db.dailyLogs.bulkPut(payload.dailyLogs);
        await db.mealTemplates.bulkPut(payload.mealTemplates);
        await db.weeklyCheckins.bulkPut(payload.weeklyCheckins);
        await db.progressionFlags.bulkPut(payload.progressionFlags);
        await db.aiMemory.bulkPut(payload.aiMemory);
        await db.nlLogs.bulkPut(payload.nlLogs);
        await db.settings.bulkPut(payload.settings);
      });
    });
  },

  async resetApp() {
    return run("resetApp", async () => {
      await db.transaction("rw", db.tables, async () => {
        await Promise.all(db.tables.map((table) => table.clear()));
      });
    });
  },

  async seedIfEmpty(seed: AppExport) {
    return run("seedIfEmpty", async () => {
      const userCount = await db.users.count();
      const exerciseCount = await db.exercises.count();
      const foodCount = await db.foodItems.count();
      if (userCount === 0) {
        await db.users.bulkPut(seed.users);
      }
      if (await db.phases.count() === 0) {
        await db.phases.bulkPut(seed.phases);
      }
      if (exerciseCount === 0) {
        await db.exercises.bulkPut(seed.exercises);
      }
      if (await db.workoutTemplates.count() === 0) {
        await db.workoutTemplates.bulkPut(seed.workoutTemplates);
      }
      if (await db.foodItems.count() === 0) {
        await db.foodItems.bulkPut(seed.foodItems);
      }
      if ((await db.mealTemplates.count()) === 0) {
        await db.mealTemplates.bulkPut(seed.mealTemplates);
      }
      if ((await db.settings.count()) === 0) {
        await db.settings.bulkPut(seed.settings);
      }
      return {
        users: await db.users.count(),
        exercises: await db.exercises.count(),
        foodItems: await db.foodItems.count()
      };
    });
  }
};
