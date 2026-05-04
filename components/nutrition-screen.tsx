"use client";

import * as React from "react";
import Fuse from "fuse.js";
import { Import, Search, Sparkles, UtensilsCrossed } from "lucide-react";
import { appendNutritionPatternMemory } from "@/lib/aiMemory";
import { searchOpenFoodFacts } from "@/lib/externalApis";
import { storageService } from "@/lib/storageService";
import { useStorage } from "@/lib/useStorage";
import { cn, formatNumber, isoToday } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { MealSlot } from "@/lib/types";

const TARGETS = {
  training: { kcal: 2500, protein: 185, carbs: 260, fat: 70 },
  rest: { kcal: 2200, protein: 165, carbs: 200, fat: 75 }
};

type SuggestedPlan = {
  templateId: string;
  name: string;
  meals: Array<{ mealSlot: MealSlot; itemName: string; grams: number }>;
};

export function NutritionScreen() {
  const foodItems = useStorage(() => storageService.listFoodItems(), []);
  const dailyLogs = useStorage(() => storageService.listDailyLogs(), []);
  const foodEntries = useStorage(() => storageService.listFoodEntries(), []);
  const mealTemplates = useStorage(() => storageService.listMealTemplates(), []);
  const user = useStorage(() => storageService.getCurrentUser(), []);
  const [query, setQuery] = React.useState("");
  const [selectedMealSlot, setSelectedMealSlot] = React.useState<MealSlot>("breakfast");
  const [message, setMessage] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const today = isoToday();
  const log = dailyLogs.data?.find((item) => item.date === today);
  const dayType = log?.dayType ?? "rest";
  const target = TARGETS[dayType === "training" ? "training" : "rest"];
  const todaysEntries = (foodEntries.data ?? []).filter((entry) => entry.loggedAt.slice(0, 10) === today);
  const todayFoodItems = foodItems.data ?? [];
  const suggestedPlan = React.useMemo<SuggestedPlan | null>(() => {
    const template = mealTemplates.data?.find((item) => item.name.toLowerCase().includes(dayType));
    if (!template) return null;
    return {
      templateId: template.id,
      name: template.name,
      meals: template.foodEntries.slice(0, 5).map((item, index) => ({
        mealSlot: (["breakfast", "lunch", "preWorkout", "dinner", "beforeBed"] as MealSlot[])[index],
        itemName: todayFoodItems.find((food) => food.id === item.foodItemId)?.nameUk ?? "Food",
        grams: item.grams
      }))
    };
  }, [dayType, mealTemplates.data, todayFoodItems]);

  const fuse = React.useMemo(
    () =>
      new Fuse(todayFoodItems, {
        keys: ["name", "nameUk", "category"],
        threshold: 0.35
      }),
    [todayFoodItems]
  );

  const filteredFoods = React.useMemo(() => {
    if (!query.trim()) {
      return todayFoodItems.slice(0, 12);
    }
    return fuse.search(query).map((result) => result.item);
  }, [query, fuse, todayFoodItems]);

  async function ensureDailyLog() {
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
      dayType: "rest"
    });
  }

  async function addFood(foodItemId: string, grams = 150, mealSlot: MealSlot = selectedMealSlot) {
    setBusy(true);
    try {
      const logRow = await ensureDailyLog();
      const item = todayFoodItems.find((food) => food.id === foodItemId);
      if (!item) {
        throw new Error("Food not found");
      }
      await storageService.addFoodEntry({
        dailyLogId: logRow.id,
        mealSlot,
        foodItemId,
        grams,
        isCheatMeal: false,
        source: "manual",
        loggedAt: new Date().toISOString()
      });
      const updated = await storageService.updateDailyLog(logRow.id, {
        totalKcal: Math.round((logRow.totalKcal ?? 0) + (item.caloriesPer100g * grams) / 100),
        totalProtein: Math.round((logRow.totalProtein ?? 0) + (item.proteinPer100g * grams) / 100),
        totalCarbs: Math.round((logRow.totalCarbs ?? 0) + (item.carbsPer100g * grams) / 100),
        totalFat: Math.round((logRow.totalFat ?? 0) + (item.fatPer100g * grams) / 100)
      });
      await appendNutritionPatternMemory(user.data?.currentPhaseWeek ?? 1);
      setMessage(`Added ${item.nameUk} (${grams}g) to ${mealSlot}.`);
      return updated;
    } finally {
      setBusy(false);
    }
  }

  async function importFood(queryText: string) {
    setBusy(true);
    try {
      const results = await searchOpenFoodFacts(queryText);
      const top = results[0];
      if (!top) {
        setMessage("No import results found.");
        return;
      }
      const record = await storageService.upsertFoodItem({
        name: top.name,
        nameUk: top.nameUk,
        caloriesPer100g: top.caloriesPer100g,
        proteinPer100g: top.proteinPer100g,
        carbsPer100g: top.carbsPer100g,
        fatPer100g: top.fatPer100g,
        fiberPer100g: top.fiberPer100g,
        barcode: top.barcode,
        category: top.category,
        isCustom: false,
        source: top.source
      });
      setMessage(`Imported ${record.nameUk} from Open Food Facts.`);
    } finally {
      setBusy(false);
    }
  }

  async function usePlan() {
    if (!suggestedPlan) return;
    setBusy(true);
    try {
      for (const meal of suggestedPlan.meals) {
        const match = fuse.search(meal.itemName)[0]?.item ?? todayFoodItems.find((item) => item.nameUk.includes(meal.itemName));
        if (match) {
          await addFood(match.id, meal.grams, meal.mealSlot);
        }
      }
      setMessage(`Applied ${suggestedPlan.name}.`);
    } finally {
      setBusy(false);
    }
  }

  const behindProtein = Math.max(0, target.protein - (log?.totalProtein ?? 0));
  const mealsLogged = todaysEntries.length;

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">Today&apos;s nutrition</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Nutrition</h1>
        </div>
        <Badge variant="ai" className="gap-1">
          <UtensilsCrossed size={12} />
          {dayType}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Macro bar</CardTitle>
          <CardDescription>
            {formatNumber(log?.totalKcal ?? 0)} / {formatNumber(target.kcal)} kcal, protein floor 160g.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-4 gap-2 text-xs">
            {[
              ["Protein", log?.totalProtein ?? 0, target.protein, "bg-ai"],
              ["Kcal", log?.totalKcal ?? 0, target.kcal, "bg-accent"],
              ["Carbs", log?.totalCarbs ?? 0, target.carbs, "bg-success"],
              ["Fat", log?.totalFat ?? 0, target.fat, "bg-warning"]
            ].map(([label, value, total, color]) => (
              <div key={String(label)} className="rounded-2xl border border-border p-3">
                <p className="text-muted">{label}</p>
                <p className="mt-1 font-semibold">{formatNumber(Number(value))}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/5">
                  <div className={cn("h-full rounded-full", color as string)} style={{ width: `${Math.min(100, (Number(value) / Number(total)) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
          {behindProtein > 40 && (
            <div className="rounded-2xl border border-ai/20 bg-ai/10 p-3 text-sm text-ai">
              Need {formatNumber(behindProtein)}g protein in the remaining meals.
              <Button size="sm" variant="ai" className="mt-2" onClick={() => setSelectedMealSlot("preWorkout")}>
                Suggest pre-workout snack
              </Button>
            </div>
          )}
          {message && <div className="rounded-2xl border border-success/20 bg-success/10 p-3 text-sm text-success">{message}</div>}
        </CardContent>
      </Card>

      {!todaysEntries.length && suggestedPlan && (
        <Card className="border-ai/20">
          <CardHeader>
            <CardTitle>Suggested Today</CardTitle>
            <CardDescription>One tap applies a full-day plan from saved templates.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 gap-2">
              {suggestedPlan.meals.map((meal) => (
                <div key={`${meal.mealSlot}-${meal.itemName}`} className="flex items-center justify-between rounded-2xl border border-border p-3">
                  <div>
                    <p className="font-medium capitalize">{meal.mealSlot}</p>
                    <p className="text-sm text-muted">{meal.itemName}</p>
                  </div>
                  <span className="text-sm text-muted">{meal.grams}g</span>
                </div>
              ))}
            </div>
            <Button className="w-full" variant="ai" onClick={() => void usePlan()} disabled={busy}>
              Use This Plan
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Food search</CardTitle>
          <CardDescription>Search local foods, or import new foods from Open Food Facts.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search гречка, chicken, yogurt..." />
            <Button variant="secondary" onClick={() => void importFood(query)} disabled={busy || query.trim().length < 2}>
              <Import size={16} />
            </Button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(["breakfast", "lunch", "preWorkout", "dinner", "beforeBed"] as MealSlot[]).map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setSelectedMealSlot(slot)}
                className={`rounded-full px-3 py-2 text-sm ${selectedMealSlot === slot ? "bg-accent text-white" : "bg-black/5 text-text dark:bg-white/5"}`}
              >
                {slot}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2">
            {filteredFoods.map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-2xl border border-border p-3">
                <div>
                  <p className="font-medium">{item.nameUk}</p>
                  <p className="text-sm text-muted">{formatNumber(item.caloriesPer100g)} kcal / 100g</p>
                </div>
                <Button size="sm" onClick={() => void addFood(item.id, 150, selectedMealSlot)} disabled={busy}>
                  Add
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Meal log</CardTitle>
          <CardDescription>{mealsLogged} entries today.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {todaysEntries.map((entry) => {
            const item = todayFoodItems.find((food) => food.id === entry.foodItemId);
            return (
              <div key={entry.id} className="flex items-center justify-between rounded-2xl border border-border p-3 text-sm">
                <div>
                  <p className="font-medium">{item?.nameUk ?? "Unknown food"}</p>
                  <p className="text-muted">{entry.mealSlot} • {entry.grams}g</p>
                </div>
                <span className="text-muted">{item ? formatNumber((item.caloriesPer100g * entry.grams) / 100) : 0} kcal</span>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
