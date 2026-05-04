"use client";

import * as React from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { appendWeeklySummaryMemory } from "@/lib/aiMemory";
import { generateWeeklySummary } from "@/lib/anthropicService";
import { storageService } from "@/lib/storageService";
import { useStorage } from "@/lib/useStorage";
import { isoToday } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function CheckInScreen() {
  const user = useStorage(() => storageService.getCurrentUser(), []);
  const checkins = useStorage(() => storageService.listWeeklyCheckins(), []);
  const dailyLogs = useStorage(() => storageService.listDailyLogs(), []);
  const [form, setForm] = React.useState({
    weight: 94,
    waist: 96,
    energy: 7,
    sleep: 7,
    knee: 7,
    back: 7,
    workouts: 4,
    notes: ""
  });
  const [summary, setSummary] = React.useState<string>("");
  const [message, setMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (user.data) {
      const weight = user.data.weightKg;
      setForm((current) => ({
        ...current,
        weight
      }));
    }
  }, [user.data]);

  const weekNumber = user.data?.currentPhaseWeek ?? 1;

  async function saveCheckIn() {
    const record = await storageService.saveWeeklyCheckin({
      weekNumber,
      date: isoToday(),
      avgWeightKg: form.weight,
      waistCm: form.waist,
      energyAvg: form.energy,
      sleepAvg: form.sleep,
      kneeAvg: form.knee,
      backAvg: form.back,
      workoutAdherence: Math.min(1, form.workouts / 5),
      nutritionAdherence: Math.min(1, (dailyLogs.data ?? []).slice(-7).filter((item) => item.totalProtein >= 160).length / 7),
      notes: form.notes
    });
    const aiSummary = await generateWeeklySummary(
      `Week ${weekNumber}, avg weight ${form.weight}kg, waist ${form.waist}cm, energy ${form.energy}/10, sleep ${form.sleep}/10, knee ${form.knee}/10, back ${form.back}/10, workouts ${form.workouts}.`
    );
    const finalSummary =
      aiSummary ||
      `Week ${weekNumber} done. Avg weight ${form.weight} kg, waist ${form.waist} cm, knee ${form.knee}/10, back ${form.back}/10.`;
    await storageService.saveWeeklyCheckin({
      ...record,
      aiSummary: finalSummary
    });
    await appendWeeklySummaryMemory({
      weekNumber,
      avgWeight: form.weight,
      weightTrend: "stable",
      waistCm: form.waist,
      workoutAdherence: Math.min(1, form.workouts / 5),
      nutritionAdherence: Math.min(1, (dailyLogs.data ?? []).slice(-7).filter((item) => item.totalProtein >= 160).length / 7),
      kneeAvg: form.knee,
      backAvg: form.back,
      aiSummary: finalSummary
    });
    setSummary(finalSummary);
    setMessage("Check-in saved.");
  }

  const last = checkins.data?.at(-1);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">Weekly check-in</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Sunday review</h1>
        </div>
        <Badge variant="ai" className="gap-1">
          <Sparkles size={12} />
          Week {weekNumber}
        </Badge>
      </div>

      {last?.aiSummary && (
        <Card className="border-ai/20">
          <CardHeader>
            <CardTitle>Last summary</CardTitle>
            <CardDescription>Stored in the check-in row and AI memory.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-ai">{last.aiSummary}</CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Check-in form</CardTitle>
          <CardDescription>One screen, all fields, one save action.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            ["Weight", "weight", 50, 140],
            ["Waist", "waist", 60, 160],
            ["Energy", "energy", 1, 10],
            ["Sleep", "sleep", 1, 10],
            ["Knees", "knee", 1, 10],
            ["Back", "back", 1, 10],
            ["Workouts", "workouts", 0, 7]
          ].map(([label, key, min, max]) => (
            <div key={String(key)}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span>{label}</span>
                <span>{form[key as keyof typeof form]}</span>
              </div>
              <input
                className="w-full"
                type="range"
                min={String(min)}
                max={String(max)}
                value={String(form[key as keyof typeof form])}
                onChange={(event) =>
                  setForm((current) => ({ ...current, [key]: Number(event.target.value) }))
                }
              />
            </div>
          ))}
          <div>
            <Input value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} placeholder="Notes" />
          </div>
          <Button className="w-full" onClick={() => void saveCheckIn()}>
            <CheckCircle2 size={16} />
            Save Check-in
          </Button>
        </CardContent>
      </Card>

      {summary && (
        <Card className="border-success/20">
          <CardHeader>
            <CardTitle>AI summary</CardTitle>
            <CardDescription>Generated after save and stored for later retrieval.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-success">{summary}</CardContent>
        </Card>
      )}

      {message && <div className="rounded-2xl border border-success/20 bg-success/10 p-3 text-sm text-success">{message}</div>}
    </div>
  );
}
