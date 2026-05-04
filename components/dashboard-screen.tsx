"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, Flame, Plus, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { storageService } from "@/lib/storageService";
import { deriveProgramPhase } from "@/lib/adaptiveEngine";
import { useStorage } from "@/lib/useStorage";
import { cn, formatNumber, isoToday } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const MACRO_TARGETS = {
  training: { kcal: 2500, protein: 185, carbs: 260, fat: 70 },
  rest: { kcal: 2200, protein: 165, carbs: 200, fat: 75 },
  cardio: { kcal: 2300, protein: 175, carbs: 230, fat: 70 }
};

export function DashboardScreen() {
  const user = useStorage(() => storageService.getCurrentUser(), []);
  const dailyLogs = useStorage(() => storageService.listDailyLogs(), []);
  const sessions = useStorage(() => storageService.listWorkoutSessions(), []);
  const memory = useStorage(() => storageService.listAiMemory(), []);
  const templates = useStorage(() => storageService.listWorkoutTemplates(), []);
  const checkins = useStorage(() => storageService.listWeeklyCheckins(), []);
  const phases = useStorage(() => storageService.listPhases(), []);
  const [localMessage, setLocalMessage] = React.useState<string | null>(null);

  const today = isoToday();
  const currentUser = user.data ?? undefined;
  const phaseInfo = currentUser ? deriveProgramPhase(currentUser.programStartDate) : { weekNumber: 1, phase: "foundation" };
  const phaseRecord = phases.data?.find((phase) => phase.name === phaseInfo.phase);
  const todaysLog = dailyLogs.data?.find((item) => item.date === today);
  const todaysSession = sessions.data?.find((item) => item.date === today && item.status !== "completed");
  const macroTarget = MACRO_TARGETS[todaysLog?.dayType ?? (todaysSession ? "training" : "rest")];
  const nutritionMemory = memory.data?.filter((entry) => entry.type === "nutrition_pattern").at(-1);
  const weeklySummary = memory.data?.filter((entry) => entry.type === "weekly_summary").at(-1);
  const adherence = (dailyLogs.data ?? []).slice(-7).filter((item) => item.totalProtein >= 160).length;
  const weeklyDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    return {
      key,
      logged: Boolean(dailyLogs.data?.find((item) => item.date === key))
    };
  });
  const isSunday = new Date().getDay() === 0;

  async function quickLogWeight() {
    const value = window.prompt("Enter today’s body weight kg", String(currentUser?.weightKg ?? 94));
    if (!value) return;
    const log = todaysLog ?? (await storageService.createDailyLog({
      date: today,
      totalKcal: 0,
      totalProtein: 0,
      totalCarbs: 0,
      totalFat: 0,
      dayType: todaysSession ? "training" : "rest"
    }));
    await storageService.updateDailyLog(log.id, { bodyWeightKg: Number(value) });
    setLocalMessage(`Saved weight ${value} kg.`);
  }

  async function quickLogWater() {
    const log = todaysLog ?? (await storageService.createDailyLog({
      date: today,
      totalKcal: 0,
      totalProtein: 0,
      totalCarbs: 0,
      totalFat: 0,
      dayType: todaysSession ? "training" : "rest"
    }));
    await storageService.updateDailyLog(log.id, { waterMl: (log.waterMl ?? 0) + 500 });
    setLocalMessage("Added 500 ml water.");
  }

  async function quickLogMeal() {
    window.location.href = "/nutrition";
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">Good to see you{currentUser?.name ? `, ${currentUser.name}` : ""}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Today</h1>
        </div>
        <Badge variant="ai" className="gap-1">
          <Sparkles size={12} />
          Week {phaseInfo.weekNumber}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Phase {phaseInfo.phase}</CardTitle>
              <CardDescription>
                {phaseRecord?.progressionRule ?? "Load progression is tracked locally."}
              </CardDescription>
            </div>
            <Badge variant="success" className="gap-1">
              <ShieldCheck size={12} />
              Ready
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-2xl border border-border bg-black/5 p-4 dark:bg-white/5">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">Today card</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <div>
                <p className="text-lg font-semibold">
                  {todaysSession ? "Workout in progress" : templates.data?.[0]?.name ?? "Upper A"}
                </p>
                <p className="text-sm text-muted">
                  {todaysSession ? `${todaysSession.totalVolumeKg ?? 0} kg volume so far` : "Tap to begin your session."}
                </p>
              </div>
              <Button onClick={() => { window.location.href = "/workout"; }}>
                Start Workout <ArrowRight size={16} />
              </Button>
            </div>
          </div>
          {weeklySummary?.content && (
            <div className="rounded-2xl border border-ai/20 bg-ai/10 p-3 text-sm text-ai">
              {String((weeklySummary.content as Record<string, unknown>).aiSummary ?? "Recent memory is ready for nudges.")}
            </div>
          )}
          {nutritionMemory?.content && typeof nutritionMemory.content === "object" && (
            <div className="rounded-2xl border border-ai/20 bg-ai/10 p-3 text-sm text-ai">
              Protein has been low in a recent pattern. We’ll push the next meal toward the weak slot.
            </div>
          )}
          {localMessage && (
            <div className="rounded-2xl border border-success/20 bg-success/10 p-3 text-sm text-success">
              {localMessage}
            </div>
          )}
          {isSunday && !checkins.data?.some((item) => item.date === today) && (
            <div className="rounded-2xl border border-warning/20 bg-warning/10 p-3 text-sm text-warning">
              Sunday check-in is due today.
              <Button className="mt-2" variant="secondary" onClick={() => { window.location.href = "/check-in"; }}>
                Open check-in
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Calories", value: todaysLog?.totalKcal ?? 0, target: macroTarget.kcal, color: "accent" },
          { label: "Protein", value: todaysLog?.totalProtein ?? 0, target: macroTarget.protein, color: "ai" },
          { label: "Carbs", value: todaysLog?.totalCarbs ?? 0, target: macroTarget.carbs, color: "success" },
          { label: "Fat", value: todaysLog?.totalFat ?? 0, target: macroTarget.fat, color: "warning" }
        ].map((ring) => (
          <Card key={ring.label} className="overflow-hidden">
            <CardContent className="p-4">
              <p className="text-sm text-muted">{ring.label}</p>
              <p className="mt-1 text-2xl font-semibold">
                {formatNumber(ring.value)}{" "}
                <span className="text-sm text-muted">/ {formatNumber(ring.target)}</span>
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/5 dark:bg-white/5">
                <div
                  className={cn("h-full rounded-full", ring.color === "accent" && "bg-accent", ring.color === "ai" && "bg-ai", ring.color === "success" && "bg-success", ring.color === "warning" && "bg-warning")}
                  style={{ width: `${Math.min(100, (ring.value / ring.target) * 100)}%` }}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick log</CardTitle>
          <CardDescription>Fast actions for the things you do most.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-2">
          <Button variant="secondary" onClick={() => void quickLogMeal()}>
            <Plus size={16} /> Meal
          </Button>
          <Button variant="secondary" onClick={() => void quickLogWeight()}>
            <Flame size={16} /> Weight
          </Button>
          <Button variant="secondary" onClick={() => void quickLogWater()}>
            <Timer size={16} /> Water
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Week strip</CardTitle>
          <CardDescription>{adherence}/7 days hit the protein floor.</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          {weeklyDays.map((day) => (
            <div
              key={day.key}
              className={`h-8 flex-1 rounded-full ${day.logged ? "bg-success" : "bg-border"}`}
              title={day.key}
            />
          ))}
        </CardContent>
      </Card>

      <motion.div
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.18 }}
      >
        <Card className="border-ai/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle size={18} className="text-ai" />
              AI nudge
            </CardTitle>
            <CardDescription>Conditional insight from recent memory, not generic motivation.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm">
              {nutritionMemory
                ? "Protein was under target recently. Pre-log dinner to protect the floor."
                : "No actionable nudge right now."}
            </p>
            <Button variant="ai" size="sm" onClick={() => { window.location.href = "/nutrition"; }}>
              Open Nutrition
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
