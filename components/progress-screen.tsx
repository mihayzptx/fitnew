"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
  LineChart,
  Line
} from "recharts";
import { ChartSpline } from "lucide-react";
import { storageService } from "@/lib/storageService";
import { useStorage } from "@/lib/useStorage";
import { formatNumber, isoToday } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ProgressScreen() {
  const dailyLogs = useStorage(() => storageService.listDailyLogs(), []);
  const sessions = useStorage(() => storageService.listWorkoutSessions(), []);
  const sets = useStorage(() => storageService.listLoggedSets(), []);
  const phases = useStorage(() => storageService.listPhases(), []);
  const checkins = useStorage(() => storageService.listWeeklyCheckins(), []);
  const exercises = useStorage(() => storageService.listExercises(), []);
  const [exerciseId, setExerciseId] = React.useState<string>("");

  const weightData = (dailyLogs.data ?? [])
    .slice(-30)
    .map((item) => ({
      date: item.date.slice(5),
      weight: item.bodyWeightKg ?? 0,
      avg: item.bodyWeightKg ?? 0
    }))
    .filter((item) => item.weight > 0);

  const volumeByWeek = Object.values(
    (sets.data ?? []).reduce<Record<string, { week: string; volume: number }>>((acc, set) => {
      const session = sessions.data?.find((item) => item.id === set.sessionId);
      const week = session?.date.slice(0, 7) ?? "unknown";
      if (!acc[week]) acc[week] = { week, volume: 0 };
      acc[week].volume += set.weightKg * set.reps;
      return acc;
    }, {})
  ).slice(-8);

  const activeExerciseId = exerciseId || exercises.data?.[0]?.id || "";
  const strengthData = (sets.data ?? [])
    .filter((set) => set.exerciseId === activeExerciseId)
    .map((set, index) => ({
      index: index + 1,
      weight: set.weightKg,
      reps: set.reps
    }));

  const macroHeatmap = (dailyLogs.data ?? []).slice(-14).map((item) => ({
    date: item.date.slice(5),
    protein: item.totalProtein,
    color: item.totalProtein >= 160 ? "#10b981" : item.totalProtein >= 120 ? "#f59e0b" : "#ef4444"
  }));

  const currentCheckin = checkins.data?.at(-1);
  const currentPhaseWeek = currentCheckin?.weekNumber ?? 1;

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">Measured progress</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Progress</h1>
        </div>
        <Badge variant="ai" className="gap-1">
          <ChartSpline size={12} />
          Live data
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Weight chart</CardTitle>
          <CardDescription>Daily body weight with a rolling feel from actual logs.</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={weightData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="weight" stroke="#f97316" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Strength chart</CardTitle>
          <CardDescription>Select an exercise and see logged weights over time.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(exercises.data ?? []).slice(0, 8).map((exercise) => (
              <button
                key={exercise.id}
                type="button"
                onClick={() => setExerciseId(exercise.id)}
                className={`rounded-full px-3 py-2 text-sm ${exerciseId === exercise.id ? "bg-accent text-white" : "bg-black/5 text-text dark:bg-white/5"}`}
              >
                {exercise.name}
              </button>
            ))}
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={strengthData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="index" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="weight" stroke="#8b5cf6" fill="#8b5cf620" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Volume chart</CardTitle>
          <CardDescription>Weekly training volume from the logged sets table.</CardDescription>
        </CardHeader>
        <CardContent className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={volumeByWeek}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="week" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="volume" fill="#10b981" radius={[12, 12, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Macro heatmap</CardTitle>
          <CardDescription>Protein compliance over the last 14 days.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-7 gap-2">
          {macroHeatmap.map((item) => (
            <div
              key={item.date}
              className="flex h-14 items-center justify-center rounded-2xl text-xs text-white"
              style={{ backgroundColor: item.color }}
            >
              {item.date}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Phase timeline</CardTitle>
          <CardDescription>10-week plan with the current week highlighted.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            {(phases.data ?? []).map((phase) => (
              <div
                key={phase.id}
                className={`flex-1 rounded-2xl border p-3 ${phase.weekStart <= currentPhaseWeek && phase.weekEnd >= currentPhaseWeek ? "border-accent bg-accent/10" : "border-border"}`}
              >
                <p className="text-xs uppercase tracking-[0.15em] text-muted">{phase.name}</p>
                <p className="mt-1 text-sm font-medium">
                  W{phase.weekStart}-{phase.weekEnd}
                </p>
              </div>
            ))}
          </div>
          <p className="text-sm text-muted">
            Current weekly check-in: {currentCheckin ? `Avg weight ${formatNumber(currentCheckin.avgWeightKg ?? 0, 1)} kg` : "none yet"}.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
