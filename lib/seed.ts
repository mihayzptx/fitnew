import type {
  AppExport,
  ExerciseRecord,
  FoodItemRecord,
  MealTemplateRecord,
  PhaseRecord,
  SettingRecord,
  UserRecord,
  WorkoutTemplateRecord
} from "@/lib/types";

function now() {
  return new Date().toISOString();
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9а-яіїєґ]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

function makeId(prefix: string, value: string) {
  return `${prefix}-${slugify(value)}`;
}

function baseRecord<T extends Record<string, unknown>>(value: T) {
  const createdAt = now();
  return {
    ...value,
    createdAt,
    updatedAt: createdAt
  };
}

type ExerciseBlueprint = Omit<
  ExerciseRecord,
  "id" | "createdAt" | "updatedAt" | "name" | "nameUk" | "equipment" | "isCustom" | "source"
> & {
  name: string;
  nameUk: string;
  equipment: string[];
};

const exerciseBlueprints: ExerciseBlueprint[] = [
  {
    name: "Incline Bench Press",
    nameUk: "Жим на похилій лаві",
    muscleGroups: ["chest", "triceps", "front delts"],
    primaryMuscles: ["upper chest"],
    secondaryMuscles: ["triceps", "anterior deltoids"],
    equipment: ["barbell", "dumbbell", "machine", "cable"],
    kneeLoadLevel: "low",
    backLoadLevel: "medium",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "horizontal press",
    instructions: "Control the eccentric and keep shoulder blades packed."
  },
  {
    name: "Flat Bench Press",
    nameUk: "Жим лежачи",
    muscleGroups: ["chest", "triceps"],
    primaryMuscles: ["pecs"],
    secondaryMuscles: ["triceps", "front delts"],
    equipment: ["barbell", "dumbbell", "machine", "smith"],
    kneeLoadLevel: "low",
    backLoadLevel: "medium",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "horizontal press",
    instructions: "Use a stable arch and keep elbows slightly tucked."
  },
  {
    name: "Seated Shoulder Press",
    nameUk: "Жим над головою сидячи",
    muscleGroups: ["shoulders", "triceps"],
    primaryMuscles: ["delts"],
    secondaryMuscles: ["triceps", "upper chest"],
    equipment: ["dumbbell", "machine", "cable", "smith"],
    kneeLoadLevel: "low",
    backLoadLevel: "medium",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "vertical press",
    instructions: "Press in a smooth line with ribs stacked."
  },
  {
    name: "Lat Pulldown",
    nameUk: "Тяга верхнього блоку",
    muscleGroups: ["back", "biceps"],
    primaryMuscles: ["lats"],
    secondaryMuscles: ["biceps", "rear delts"],
    equipment: ["machine", "cable"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "vertical pull",
    instructions: "Pull elbows to ribs and avoid leaning back."
  },
  {
    name: "Seated Row",
    nameUk: "Тяга сидячи",
    muscleGroups: ["back", "biceps"],
    primaryMuscles: ["mid back"],
    secondaryMuscles: ["lats", "biceps"],
    equipment: ["machine", "cable", "dumbbell"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "horizontal pull",
    instructions: "Pause at the torso and keep the chest proud."
  },
  {
    name: "Romanian Deadlift",
    nameUk: "Румунська тяга",
    muscleGroups: ["posterior chain", "hamstrings", "glutes"],
    primaryMuscles: ["hamstrings"],
    secondaryMuscles: ["glutes", "spinal erectors"],
    equipment: ["barbell", "dumbbell", "smith"],
    kneeLoadLevel: "medium",
    backLoadLevel: "high",
    injurySafe: false,
    isForbidden: false,
    movementPattern: "hinge",
    instructions: "Keep the bar close and stop before lumbar round."
  },
  {
    name: "Leg Press",
    nameUk: "Жим ногами",
    muscleGroups: ["quads", "glutes"],
    primaryMuscles: ["quads"],
    secondaryMuscles: ["glutes", "hamstrings"],
    equipment: ["machine"],
    kneeLoadLevel: "medium",
    backLoadLevel: "medium",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "knee-dominant",
    instructions: "Use controlled depth and keep knees tracking."
  },
  {
    name: "Hack Squat",
    nameUk: "Гак-присідання",
    muscleGroups: ["quads", "glutes"],
    primaryMuscles: ["quads"],
    secondaryMuscles: ["glutes"],
    equipment: ["machine"],
    kneeLoadLevel: "high",
    backLoadLevel: "medium",
    injurySafe: false,
    isForbidden: false,
    movementPattern: "squat",
    instructions: "Stay braced and avoid bottom bounce."
  },
  {
    name: "Cable Fly",
    nameUk: "Зведення в кросовері",
    muscleGroups: ["chest"],
    primaryMuscles: ["pecs"],
    secondaryMuscles: ["front delts"],
    equipment: ["cable", "machine"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "horizontal adduction",
    instructions: "Keep a slight elbow bend and squeeze through the midline."
  },
  {
    name: "Lateral Raise",
    nameUk: "Підйом гантелей в сторони",
    muscleGroups: ["shoulders"],
    primaryMuscles: ["side delts"],
    secondaryMuscles: ["upper traps"],
    equipment: ["dumbbell", "cable", "machine"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "shoulder abduction",
    instructions: "Lead with elbows and stop around shoulder height."
  },
  {
    name: "Face Pull",
    nameUk: "Тяга до обличчя",
    muscleGroups: ["shoulders", "upper back"],
    primaryMuscles: ["rear delts"],
    secondaryMuscles: ["mid traps", "rotator cuff"],
    equipment: ["cable"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "scapular retraction",
    instructions: "Pull to eyebrows and externally rotate at the end."
  },
  {
    name: "Triceps Pushdown",
    nameUk: "Розгинання на блоці",
    muscleGroups: ["triceps"],
    primaryMuscles: ["triceps"],
    secondaryMuscles: ["forearms"],
    equipment: ["cable"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "elbow extension",
    instructions: "Keep elbows pinned and extend fully without locking hard."
  },
  {
    name: "Biceps Curl",
    nameUk: "Згинання на біцепс",
    muscleGroups: ["biceps"],
    primaryMuscles: ["biceps"],
    secondaryMuscles: ["brachialis"],
    equipment: ["dumbbell", "barbell", "cable", "machine"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "elbow flexion",
    instructions: "Avoid swinging and keep wrists neutral."
  },
  {
    name: "Leg Extension",
    nameUk: "Розгинання ніг",
    muscleGroups: ["quads"],
    primaryMuscles: ["quads"],
    secondaryMuscles: [],
    equipment: ["machine"],
    kneeLoadLevel: "high",
    backLoadLevel: "low",
    injurySafe: false,
    isForbidden: false,
    movementPattern: "knee extension",
    instructions: "Use controlled tempo and avoid snapping lockout."
  },
  {
    name: "Leg Curl",
    nameUk: "Згинання ніг",
    muscleGroups: ["hamstrings"],
    primaryMuscles: ["hamstrings"],
    secondaryMuscles: [],
    equipment: ["machine"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "knee flexion",
    instructions: "Squeeze at peak contraction and lower under control."
  },
  {
    name: "Hip Thrust",
    nameUk: "Ягідний міст",
    muscleGroups: ["glutes"],
    primaryMuscles: ["glutes"],
    secondaryMuscles: ["hamstrings"],
    equipment: ["barbell", "dumbbell", "machine"],
    kneeLoadLevel: "medium",
    backLoadLevel: "medium",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "hip extension",
    instructions: "Posteriorly tilt the pelvis at lockout."
  },
  {
    name: "Calf Raise",
    nameUk: "Підйом на носки",
    muscleGroups: ["calves"],
    primaryMuscles: ["calves"],
    secondaryMuscles: [],
    equipment: ["machine", "dumbbell", "bodyweight"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "ankle plantar flexion",
    instructions: "Full stretch at the bottom and controlled pause at the top."
  },
  {
    name: "Chest Supported Row",
    nameUk: "Тяга з опорою на груди",
    muscleGroups: ["back"],
    primaryMuscles: ["mid back"],
    secondaryMuscles: ["lats", "rear delts"],
    equipment: ["machine", "dumbbell"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "horizontal pull",
    instructions: "Drive elbows back without lumbar extension."
  },
  {
    name: "Single Arm Cable Row",
    nameUk: "Одноручна тяга блоку",
    muscleGroups: ["back"],
    primaryMuscles: ["lats"],
    secondaryMuscles: ["rear delts", "biceps"],
    equipment: ["cable"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "horizontal pull",
    instructions: "Reach long at the start and drive the elbow back."
  },
  {
    name: "Pull-Up",
    nameUk: "Підтягування",
    muscleGroups: ["back", "biceps"],
    primaryMuscles: ["lats"],
    secondaryMuscles: ["biceps", "lower traps"],
    equipment: ["bodyweight", "assisted machine"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "vertical pull",
    instructions: "Start from a dead hang if tolerated and lead with the chest."
  },
  {
    name: "Plank",
    nameUk: "Планка",
    muscleGroups: ["core"],
    primaryMuscles: ["deep core"],
    secondaryMuscles: ["glutes", "shoulders"],
    equipment: ["bodyweight"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "anti-extension",
    instructions: "Hold a straight line and breathe behind the brace."
  },
  {
    name: "Pallof Press",
    nameUk: "Жим Палофа",
    muscleGroups: ["core"],
    primaryMuscles: ["obliques"],
    secondaryMuscles: ["deep core"],
    equipment: ["cable", "band"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "anti-rotation",
    instructions: "Press straight out and resist twisting."
  },
  {
    name: "Step-Up",
    nameUk: "Зашагування на тумбу",
    muscleGroups: ["quads", "glutes"],
    primaryMuscles: ["quads"],
    secondaryMuscles: ["glutes"],
    equipment: ["dumbbell", "bodyweight"],
    kneeLoadLevel: "high",
    backLoadLevel: "low",
    injurySafe: false,
    isForbidden: false,
    movementPattern: "single-leg squat",
    instructions: "Keep pelvis level and drive through the full foot."
  },
  {
    name: "Walking Lunge",
    nameUk: "Випади ходьбою",
    muscleGroups: ["quads", "glutes"],
    primaryMuscles: ["quads"],
    secondaryMuscles: ["glutes", "hamstrings"],
    equipment: ["dumbbell", "bodyweight"],
    kneeLoadLevel: "high",
    backLoadLevel: "low",
    injurySafe: false,
    isForbidden: false,
    movementPattern: "single-leg squat",
    instructions: "Keep stride controlled and torso upright."
  },
  {
    name: "Machine Chest Press",
    nameUk: "Жим у тренажері",
    muscleGroups: ["chest", "triceps"],
    primaryMuscles: ["pecs"],
    secondaryMuscles: ["triceps"],
    equipment: ["machine"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "horizontal press",
    instructions: "Push through the handles without losing scapular control."
  },
  {
    name: "Machine Shoulder Press",
    nameUk: "Жим плечей у тренажері",
    muscleGroups: ["shoulders"],
    primaryMuscles: ["delts"],
    secondaryMuscles: ["triceps"],
    equipment: ["machine"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "vertical press",
    instructions: "Keep wrists stacked over elbows and rib cage controlled."
  },
  {
    name: "Cable Pullover",
    nameUk: "Пуловер на блоці",
    muscleGroups: ["back", "lats"],
    primaryMuscles: ["lats"],
    secondaryMuscles: ["serratus"],
    equipment: ["cable"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "shoulder extension",
    instructions: "Think about pulling the upper arm to the hip."
  },
  {
    name: "Reverse Fly",
    nameUk: "Розведення на задню дельту",
    muscleGroups: ["shoulders", "upper back"],
    primaryMuscles: ["rear delts"],
    secondaryMuscles: ["mid traps"],
    equipment: ["dumbbell", "cable", "machine"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "horizontal abduction",
    instructions: "Move from the shoulder, not the hands."
  },
  {
    name: "Ab Crunch",
    nameUk: "Скручування на прес",
    muscleGroups: ["core"],
    primaryMuscles: ["rectus abdominis"],
    secondaryMuscles: [],
    equipment: ["bodyweight", "machine"],
    kneeLoadLevel: "low",
    backLoadLevel: "low",
    injurySafe: true,
    isForbidden: false,
    movementPattern: "spinal flexion",
    instructions: "Curl the ribs toward the pelvis with control."
  }
];

const forbiddenExercises: ExerciseRecord[] = [
  {
    id: makeId("ex", "barbell-squat"),
    name: "Barbell Squat",
    nameUk: "Присідання зі штангою",
    muscleGroups: ["quads", "glutes"],
    primaryMuscles: ["quads"],
    secondaryMuscles: ["glutes", "core"],
    equipment: ["barbell"],
    kneeLoadLevel: "high",
    backLoadLevel: "high",
    injurySafe: false,
    isForbidden: true,
    movementPattern: "squat",
    instructions: "Forbidden movement for this program.",
    isCustom: false,
    source: "builtin",
    ...baseRecord({})
  } as ExerciseRecord,
  {
    id: makeId("ex", "barbell-deadlift-from-floor"),
    name: "Barbell Deadlift From Floor",
    nameUk: "Станова тяга зі штанги з підлоги",
    muscleGroups: ["posterior chain"],
    primaryMuscles: ["glutes", "hamstrings"],
    secondaryMuscles: ["spinal erectors"],
    equipment: ["barbell"],
    kneeLoadLevel: "medium",
    backLoadLevel: "high",
    injurySafe: false,
    isForbidden: true,
    movementPattern: "hinge",
    instructions: "Forbidden movement for this program.",
    isCustom: false,
    source: "builtin",
    ...baseRecord({})
  } as ExerciseRecord,
  {
    id: makeId("ex", "box-jump"),
    name: "Box Jump",
    nameUk: "Стрибок на тумбу",
    muscleGroups: ["power", "quads"],
    primaryMuscles: ["quads"],
    secondaryMuscles: ["calves"],
    equipment: ["box"],
    kneeLoadLevel: "high",
    backLoadLevel: "low",
    injurySafe: false,
    isForbidden: true,
    movementPattern: "plyometric",
    instructions: "Forbidden movement for this program.",
    isCustom: false,
    source: "builtin",
    ...baseRecord({})
  } as ExerciseRecord,
  {
    id: makeId("ex", "running"),
    name: "Running",
    nameUk: "Біг",
    muscleGroups: ["cardio"],
    primaryMuscles: ["legs"],
    secondaryMuscles: ["calves"],
    equipment: ["outdoor"],
    kneeLoadLevel: "high",
    backLoadLevel: "medium",
    injurySafe: false,
    isForbidden: true,
    movementPattern: "cardio",
    instructions: "Forbidden movement for this program.",
    isCustom: false,
    source: "builtin",
    ...baseRecord({})
  } as ExerciseRecord,
  {
    id: makeId("ex", "bulgarian-split-squat"),
    name: "Bulgarian Split Squat",
    nameUk: "Болгарські випади",
    muscleGroups: ["quads", "glutes"],
    primaryMuscles: ["quads"],
    secondaryMuscles: ["glutes"],
    equipment: ["dumbbell", "bodyweight"],
    kneeLoadLevel: "high",
    backLoadLevel: "low",
    injurySafe: false,
    isForbidden: true,
    movementPattern: "single-leg squat",
    instructions: "Forbidden movement for this program.",
    isCustom: false,
    source: "builtin",
    ...baseRecord({})
  } as ExerciseRecord
];

const equipmentVariants = [
  "Barbell",
  "Dumbbell",
  "Machine",
  "Cable"
];

const nutritionBlueprints = [
  { nameUk: "гречка", kcal: 343, protein: 13.3, carbs: 71.5, fat: 3.4, fiber: 10.0, category: "grains" },
  { nameUk: "рис", kcal: 365, protein: 7.1, carbs: 80.0, fat: 0.7, fiber: 1.3, category: "grains" },
  { nameUk: "вівсянка", kcal: 389, protein: 16.9, carbs: 66.3, fat: 6.9, fiber: 10.6, category: "grains" },
  { nameUk: "куряче філе", kcal: 165, protein: 31.0, carbs: 0.0, fat: 3.6, fiber: 0.0, category: "protein" },
  { nameUk: "яловичина", kcal: 250, protein: 26.0, carbs: 0.0, fat: 15.0, fiber: 0.0, category: "protein" },
  { nameUk: "тріска", kcal: 82, protein: 18.0, carbs: 0.0, fat: 0.7, fiber: 0.0, category: "protein" },
  { nameUk: "скумбрія", kcal: 205, protein: 19.0, carbs: 0.0, fat: 14.0, fiber: 0.0, category: "protein" },
  { nameUk: "лосось", kcal: 208, protein: 20.0, carbs: 0.0, fat: 13.0, fiber: 0.0, category: "protein" },
  { nameUk: "яйця", kcal: 143, protein: 13.0, carbs: 1.1, fat: 10.0, fiber: 0.0, category: "protein" },
  { nameUk: "сир 2%", kcal: 81, protein: 17.0, carbs: 3.3, fat: 2.0, fiber: 0.0, category: "dairy" },
  { nameUk: "сир 5%", kcal: 121, protein: 16.7, carbs: 3.4, fat: 5.0, fiber: 0.0, category: "dairy" },
  { nameUk: "сир 9%", kcal: 159, protein: 15.0, carbs: 3.0, fat: 9.0, fiber: 0.0, category: "dairy" },
  { nameUk: "грецький йогурт 2%", kcal: 73, protein: 9.0, carbs: 3.6, fat: 2.0, fiber: 0.0, category: "dairy" },
  { nameUk: "грецький йогурт 5%", kcal: 97, protein: 8.7, carbs: 3.9, fat: 5.0, fiber: 0.0, category: "dairy" },
  { nameUk: "хліб цільнозерновий", kcal: 247, protein: 13.0, carbs: 41.0, fat: 4.2, fiber: 7.0, category: "bakery" },
  { nameUk: "хліб білий", kcal: 265, protein: 9.0, carbs: 49.0, fat: 3.2, fiber: 2.7, category: "bakery" },
  { nameUk: "картопля варена", kcal: 87, protein: 2.0, carbs: 20.0, fat: 0.1, fiber: 1.8, category: "vegetable" },
  { nameUk: "картопля запечена", kcal: 93, protein: 2.5, carbs: 21.2, fat: 0.1, fiber: 2.2, category: "vegetable" },
  { nameUk: "броколі", kcal: 34, protein: 2.8, carbs: 6.6, fat: 0.4, fiber: 2.6, category: "vegetable" },
  { nameUk: "шпинат", kcal: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fiber: 2.2, category: "vegetable" },
  { nameUk: "помідор", kcal: 18, protein: 0.9, carbs: 3.9, fat: 0.2, fiber: 1.2, category: "vegetable" },
  { nameUk: "огірок", kcal: 15, protein: 0.7, carbs: 3.6, fat: 0.1, fiber: 0.5, category: "vegetable" },
  { nameUk: "перець", kcal: 31, protein: 1.0, carbs: 6.0, fat: 0.3, fiber: 2.1, category: "vegetable" },
  { nameUk: "оливкова олія", kcal: 884, protein: 0.0, carbs: 0.0, fat: 100.0, fiber: 0.0, category: "fat" },
  { nameUk: "мигдаль", kcal: 579, protein: 21.2, carbs: 21.6, fat: 49.9, fiber: 12.5, category: "nuts" },
  { nameUk: "волоський горіх", kcal: 654, protein: 15.2, carbs: 13.7, fat: 65.2, fiber: 6.7, category: "nuts" },
  { nameUk: "банан", kcal: 89, protein: 1.1, carbs: 22.8, fat: 0.3, fiber: 2.6, category: "fruit" },
  { nameUk: "яблуко", kcal: 52, protein: 0.3, carbs: 13.8, fat: 0.2, fiber: 2.4, category: "fruit" },
  { nameUk: "борщ", kcal: 45, protein: 2.0, carbs: 5.0, fat: 2.0, fiber: 1.5, category: "meal" },
  { nameUk: "вареники", kcal: 210, protein: 7.0, carbs: 31.0, fat: 6.0, fiber: 2.0, category: "meal" },
  { nameUk: "гречаники", kcal: 170, protein: 11.0, carbs: 14.0, fat: 7.0, fiber: 2.5, category: "meal" },
  { nameUk: "куряче філе варене", kcal: 160, protein: 31.0, carbs: 0.0, fat: 3.0, fiber: 0.0, category: "protein" },
  { nameUk: "куряче філе запечене", kcal: 165, protein: 31.5, carbs: 0.0, fat: 3.4, fiber: 0.0, category: "protein" },
  { nameUk: "tofu", kcal: 144, protein: 17.0, carbs: 3.0, fat: 8.0, fiber: 2.0, category: "protein" },
  { nameUk: "edamame", kcal: 122, protein: 11.9, carbs: 8.9, fat: 5.2, fiber: 5.2, category: "protein" },
  { nameUk: "whey protein", kcal: 400, protein: 80.0, carbs: 10.0, fat: 6.0, fiber: 1.0, category: "supplement" },
  { nameUk: "creatine", kcal: 0, protein: 0.0, carbs: 0.0, fat: 0.0, fiber: 0.0, category: "supplement" },
  { nameUk: "rice cakes", kcal: 387, protein: 8.0, carbs: 81.0, fat: 3.2, fiber: 4.0, category: "grains" },
  { nameUk: "turkey breast", kcal: 135, protein: 29.0, carbs: 0.0, fat: 1.5, fiber: 0.0, category: "protein" },
  { nameUk: "peanut butter", kcal: 588, protein: 25.0, carbs: 20.0, fat: 50.0, fiber: 6.0, category: "fat" }
];

const prepVariants = [
  "raw",
  "boiled",
  "baked",
  "cooked",
  "steamed",
  "grilled",
  "ready",
  "homemade"
];

function makeExerciseRecord(blueprint: ExerciseBlueprint, suffix: string): ExerciseRecord {
  const id = makeId("ex", `${blueprint.name}-${suffix}`);
  return {
    id,
    name: `${blueprint.name} (${suffix})`,
    nameUk: `${blueprint.nameUk} (${suffix})`,
    muscleGroups: blueprint.muscleGroups,
    primaryMuscles: blueprint.primaryMuscles,
    secondaryMuscles: blueprint.secondaryMuscles,
    equipment: [suffix.toLowerCase()],
    kneeLoadLevel: blueprint.kneeLoadLevel,
    backLoadLevel: blueprint.backLoadLevel,
    injurySafe: blueprint.injurySafe,
    isForbidden: false,
    movementPattern: blueprint.movementPattern,
    instructions: blueprint.instructions,
    isCustom: false,
    source: "builtin",
    ...baseRecord({})
  } as ExerciseRecord;
}

function makeFoodRecord(
  blueprint: (typeof nutritionBlueprints)[number],
  variant: string,
  factor = 1
): FoodItemRecord {
  const id = makeId("food", `${blueprint.nameUk}-${variant}`);
  return {
    id,
    name: `${blueprint.nameUk} ${variant}`.trim(),
    nameUk: `${blueprint.nameUk} ${variant}`.trim(),
    caloriesPer100g: Math.round(blueprint.kcal * factor),
    proteinPer100g: Number((blueprint.protein * factor).toFixed(1)),
    carbsPer100g: Number((blueprint.carbs * factor).toFixed(1)),
    fatPer100g: Number((blueprint.fat * factor).toFixed(1)),
    fiberPer100g: Number((blueprint.fiber * factor).toFixed(1)),
    barcode: undefined,
    category: blueprint.category,
    isCustom: false,
    source: "builtin",
    ...baseRecord({})
  } as FoodItemRecord;
}

function makeWorkoutTemplates(exerciseIds: string[]): WorkoutTemplateRecord[] {
  return [
    {
      id: makeId("template", "upper-a"),
      name: "Upper A",
      type: "upper",
      exerciseIds: exerciseIds.slice(0, 8),
      defaultSets: 3,
      defaultReps: 10,
      defaultRpe: 7,
      estimatedDuration: 60,
      ...baseRecord({})
    } as WorkoutTemplateRecord,
    {
      id: makeId("template", "upper-b"),
      name: "Upper B",
      type: "upper",
      exerciseIds: exerciseIds.slice(8, 16),
      defaultSets: 3,
      defaultReps: 8,
      defaultRpe: 7,
      estimatedDuration: 60,
      ...baseRecord({})
    } as WorkoutTemplateRecord,
    {
      id: makeId("template", "lower"),
      name: "Lower",
      type: "lower",
      exerciseIds: exerciseIds.slice(16, 24),
      defaultSets: 4,
      defaultReps: 8,
      defaultRpe: 7,
      estimatedDuration: 70,
      ...baseRecord({})
    } as WorkoutTemplateRecord,
    {
      id: makeId("template", "cardio-core"),
      name: "Cardio + Core",
      type: "cardio",
      exerciseIds: exerciseIds.slice(24, 32),
      defaultSets: 2,
      defaultReps: 15,
      defaultRpe: 6,
      estimatedDuration: 45,
      ...baseRecord({})
    } as WorkoutTemplateRecord
  ];
}

function makeMealTemplates(foodItems: FoodItemRecord[]): MealTemplateRecord[] {
  const lookup = new Map(foodItems.map((item) => [item.nameUk, item]));
  const meal = (nameUk: string, grams: number) => ({
    foodItemId: lookup.get(nameUk)?.id ?? foodItems[0].id,
    grams
  });

  return [
    {
      id: makeId("meal-template", "training-breakfast"),
      name: "Training Breakfast",
      mealSlot: "breakfast",
      foodEntries: [meal("вівсянка boiled", 80), meal("whey protein ready", 30), meal("банан raw", 120)],
      totalKcal: 620,
      totalProtein: 48,
      isCustom: false,
      ...baseRecord({})
    } as MealTemplateRecord,
    {
      id: makeId("meal-template", "training-lunch"),
      name: "Training Lunch",
      mealSlot: "lunch",
      foodEntries: [meal("гречка boiled", 150), meal("куряче філе grilled", 180), meal("броколі steamed", 120)],
      totalKcal: 680,
      totalProtein: 55,
      isCustom: false,
      ...baseRecord({})
    } as MealTemplateRecord,
    {
      id: makeId("meal-template", "training-preworkout"),
      name: "Training Pre Workout",
      mealSlot: "preWorkout",
      foodEntries: [meal("rice cakes ready", 40), meal("грецький йогурт 2% ready", 200)],
      totalKcal: 330,
      totalProtein: 28,
      isCustom: false,
      ...baseRecord({})
    } as MealTemplateRecord,
    {
      id: makeId("meal-template", "training-dinner"),
      name: "Training Dinner",
      mealSlot: "dinner",
      foodEntries: [meal("рис boiled", 180), meal("лосось grilled", 160), meal("помідор raw", 120)],
      totalKcal: 720,
      totalProtein: 48,
      isCustom: false,
      ...baseRecord({})
    } as MealTemplateRecord,
    {
      id: makeId("meal-template", "training-before-bed"),
      name: "Training Before Bed",
      mealSlot: "beforeBed",
      foodEntries: [meal("сир 5% ready", 250), meal("волоський горіх raw", 20)],
      totalKcal: 320,
      totalProtein: 33,
      isCustom: false,
      ...baseRecord({})
    } as MealTemplateRecord,
    {
      id: makeId("meal-template", "rest-breakfast"),
      name: "Rest Breakfast",
      mealSlot: "breakfast",
      foodEntries: [meal("яйця ready", 180), meal("хліб цільнозерновий baked", 80), meal("огірок raw", 100)],
      totalKcal: 520,
      totalProtein: 36,
      isCustom: false,
      ...baseRecord({})
    } as MealTemplateRecord,
    {
      id: makeId("meal-template", "rest-lunch"),
      name: "Rest Lunch",
      mealSlot: "lunch",
      foodEntries: [meal("яловичина grilled", 180), meal("картопля запечена baked", 220), meal("шпинат steamed", 100)],
      totalKcal: 650,
      totalProtein: 46,
      isCustom: false,
      ...baseRecord({})
    } as MealTemplateRecord,
    {
      id: makeId("meal-template", "rest-preworkout"),
      name: "Rest Snack",
      mealSlot: "preWorkout",
      foodEntries: [meal("грецький йогурт 5% ready", 200), meal("яблуко raw", 150)],
      totalKcal: 260,
      totalProtein: 20,
      isCustom: false,
      ...baseRecord({})
    } as MealTemplateRecord,
    {
      id: makeId("meal-template", "rest-dinner"),
      name: "Rest Dinner",
      mealSlot: "dinner",
      foodEntries: [meal("куряче філе baked", 180), meal("борщ homemade", 300), meal("перець raw", 100)],
      totalKcal: 610,
      totalProtein: 48,
      isCustom: false,
      ...baseRecord({})
    } as MealTemplateRecord,
    {
      id: makeId("meal-template", "rest-before-bed"),
      name: "Rest Before Bed",
      mealSlot: "beforeBed",
      foodEntries: [meal("сир 2% ready", 220), meal("мигдаль raw", 15)],
      totalKcal: 250,
      totalProtein: 34,
      isCustom: false,
      ...baseRecord({})
    } as MealTemplateRecord
  ];
}

export function buildSeedPayload(): AppExport {
  const safeExercises = exerciseBlueprints.flatMap((blueprint) =>
    equipmentVariants.map((variant) => makeExerciseRecord(blueprint, variant))
  );
  const exercises = [...forbiddenExercises, ...safeExercises];
  const exerciseIds = exercises.filter((exercise) => !exercise.isForbidden).map((exercise) => exercise.id);

  const foods = nutritionBlueprints.flatMap((blueprint) =>
    prepVariants.map((variant, index) =>
      makeFoodRecord(blueprint, variant, 1 + index * 0.015)
    )
  );

  const workoutTemplates = makeWorkoutTemplates(exerciseIds);
  const mealTemplates = makeMealTemplates(foods);
  const phases: PhaseRecord[] = [
    {
      id: makeId("phase", "foundation"),
      name: "foundation",
      weekStart: 1,
      weekEnd: 4,
      rpeMin: 6,
      rpeMax: 7,
      volumeTarget: 100,
      progressionRule: "Add 2.5kg when last set lands at or below target RPE.",
      ...baseRecord({})
    } as PhaseRecord,
    {
      id: makeId("phase", "volume"),
      name: "volume",
      weekStart: 5,
      weekEnd: 7,
      rpeMin: 7,
      rpeMax: 8,
      volumeTarget: 120,
      progressionRule: "Add one top set or 5% load when recovery remains stable.",
      ...baseRecord({})
    } as PhaseRecord,
    {
      id: makeId("phase", "intensification"),
      name: "intensification",
      weekStart: 8,
      weekEnd: 9,
      rpeMin: 8,
      rpeMax: 9,
      volumeTarget: 90,
      progressionRule: "Hold volume and nudge load only when bar speed remains crisp.",
      ...baseRecord({})
    } as PhaseRecord,
    {
      id: makeId("phase", "deload"),
      name: "deload",
      weekStart: 10,
      weekEnd: 10,
      rpeMin: 5,
      rpeMax: 6,
      volumeTarget: 60,
      progressionRule: "Reduce volume by 40% and keep movement quality high.",
      ...baseRecord({})
    } as PhaseRecord
  ];

  const users: UserRecord[] = [
    {
      id: makeId("user", "demo-athlete"),
      name: "Demo Athlete",
      age: 31,
      heightCm: 178,
      weightKg: 94.2,
      gender: "male",
      trainingLevel: "intermediate",
      goals: ["recomposition", "strength"],
      injuryFlags: ["both"],
      currentPhaseWeek: 3,
      programStartDate: "2026-04-13",
      ...baseRecord({})
    } as UserRecord
  ];

  const settings: SettingRecord[] = [
    {
      id: makeId("setting", "anthropic-key"),
      key: "anthropicApiKey",
      value: "",
      ...baseRecord({})
    } as SettingRecord,
    {
      id: makeId("setting", "ai-suggestions-enabled"),
      key: "aiSuggestionsEnabled",
      value: true,
      ...baseRecord({})
    } as SettingRecord
  ];

  return {
    schemaVersion: 1,
    users,
    phases,
    exercises,
    workoutTemplates,
    workoutSessions: [],
    loggedSets: [],
    foodItems: foods,
    foodEntries: [],
    dailyLogs: [],
    mealTemplates,
    weeklyCheckins: [],
    progressionFlags: [],
    aiMemory: [],
    nlLogs: [],
    settings
  };
}
