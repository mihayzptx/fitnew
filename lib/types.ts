export type UUID = string;

export type TrainingLevel = "beginner" | "intermediate" | "advanced";
export type Gender = "female" | "male" | "nonbinary" | "prefer_not_to_say";
export type InjuryFlag = "knee" | "back" | "both" | "none";
export type PhaseName = "foundation" | "volume" | "intensification" | "deload";
export type SessionStatus = "completed" | "partial" | "skipped";
export type DayType = "training" | "rest" | "cardio";
export type MealSlot =
  | "breakfast"
  | "lunch"
  | "preWorkout"
  | "dinner"
  | "beforeBed";
export type LogSource = "manual" | "ai_suggestion" | "nl_parsed" | "template";
export type FoodSource = "builtin" | "openfoodfacts" | "usda" | "custom";
export type ExerciseSource = "builtin" | "custom";
export type ProgramWeek = number;
export type PainLevel = number;
export type ProgressionFlagType = "increase" | "maintain" | "decrease";
export type AIRecordType =
  | "user_profile"
  | "weekly_summary"
  | "exercise_history"
  | "nutrition_pattern"
  | "injury_note";

export interface BaseRecord {
  id: UUID;
  createdAt: string;
  updatedAt?: string;
}

export interface UserRecord extends BaseRecord {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  gender: Gender;
  trainingLevel: TrainingLevel;
  goals: string[];
  injuryFlags: InjuryFlag[];
  currentPhaseWeek: number;
  programStartDate: string;
}

export interface PhaseRecord extends BaseRecord {
  name: PhaseName;
  weekStart: number;
  weekEnd: number;
  rpeMin: number;
  rpeMax: number;
  volumeTarget: number;
  progressionRule: string;
}

export interface ExerciseRecord extends BaseRecord {
  name: string;
  nameUk: string;
  muscleGroups: string[];
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string[];
  kneeLoadLevel: "low" | "medium" | "high";
  backLoadLevel: "low" | "medium" | "high";
  injurySafe: boolean;
  isForbidden: boolean;
  movementPattern: string;
  instructions: string;
  isCustom: boolean;
  source: ExerciseSource;
}

export interface WorkoutTemplateRecord extends BaseRecord {
  name: string;
  type: "upper" | "lower" | "cardio" | "core" | "full";
  exerciseIds: string[];
  defaultSets: number;
  defaultReps: number;
  defaultRpe: number;
  estimatedDuration: number;
}

export interface WorkoutSessionRecord extends BaseRecord {
  templateId: string;
  date: string;
  status: SessionStatus;
  skipReason?: string;
  skipNote?: string;
  kneeDiscomfort?: number;
  backDiscomfort?: number;
  energyLevel?: number;
  durationMinutes?: number;
  totalVolumeKg?: number;
  notes?: string;
}

export interface LoggedSetRecord extends BaseRecord {
  sessionId: string;
  exerciseId: string;
  setNumber: number;
  weightKg: number;
  reps: number;
  rpe: number;
  completedAt: string;
  source: LogSource;
}

export interface FoodItemRecord extends BaseRecord {
  name: string;
  nameUk: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  barcode?: string;
  category: string;
  isCustom: boolean;
  source: FoodSource;
}

export interface FoodEntryRecord extends BaseRecord {
  dailyLogId: string;
  mealSlot: MealSlot;
  foodItemId: string;
  grams: number;
  isCheatMeal: boolean;
  source: LogSource;
  loggedAt: string;
}

export interface DailyLogRecord extends BaseRecord {
  date: string;
  totalKcal: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  bodyWeightKg?: number;
  waterMl?: number;
  energyLevel?: number;
  sleepQuality?: number;
  notes?: string;
  dayType: DayType;
}

export interface MealTemplateRecord extends BaseRecord {
  name: string;
  mealSlot: MealSlot;
  foodEntries: Array<{
    foodItemId: string;
    grams: number;
  }>;
  totalKcal: number;
  totalProtein: number;
  isCustom: boolean;
}

export interface WeeklyCheckinRecord extends BaseRecord {
  weekNumber: number;
  date: string;
  avgWeightKg?: number;
  waistCm?: number;
  energyAvg?: number;
  sleepAvg?: number;
  kneeAvg?: number;
  backAvg?: number;
  workoutAdherence?: number;
  nutritionAdherence?: number;
  notes?: string;
  aiSummary?: string;
}

export interface ProgressionFlagRecord extends BaseRecord {
  exerciseId: string;
  sessionId: string;
  flagType: ProgressionFlagType;
  suggestedWeightKg: number;
  reason: string;
  applied: boolean;
  appliedAt?: string;
}

export interface AIMemoryRecord extends BaseRecord {
  type: AIRecordType;
  content: Record<string, unknown>;
  weekNumber: number;
}

export interface NLLogRecord extends BaseRecord {
  rawInput: string;
  parsedType: string;
  parsedData: Record<string, unknown>;
  confidence: number;
  accepted: boolean;
}

export interface SettingRecord extends BaseRecord {
  key: string;
  value: unknown;
}

export interface AppExport {
  schemaVersion: number;
  users: UserRecord[];
  phases: PhaseRecord[];
  exercises: ExerciseRecord[];
  workoutTemplates: WorkoutTemplateRecord[];
  workoutSessions: WorkoutSessionRecord[];
  loggedSets: LoggedSetRecord[];
  foodItems: FoodItemRecord[];
  foodEntries: FoodEntryRecord[];
  dailyLogs: DailyLogRecord[];
  mealTemplates: MealTemplateRecord[];
  weeklyCheckins: WeeklyCheckinRecord[];
  progressionFlags: ProgressionFlagRecord[];
  aiMemory: AIMemoryRecord[];
  nlLogs: NLLogRecord[];
  settings: SettingRecord[];
}
