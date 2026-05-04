"use client";

import * as React from "react";
import { Check, ChevronRight, Dumbbell, Sparkles } from "lucide-react";
import { generatePainSwapSuggestion } from "@/lib/anthropicService";
import { appendExerciseHistoryMemory } from "@/lib/aiMemory";
import { storageService } from "@/lib/storageService";
import { useStorage } from "@/lib/useStorage";
import { cn, formatNumber, isoToday } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type DraftState = Record<string, { weightKg: string; reps: string; rpe: string }>;

function lowKneeAlternative(name: string) {
  const map: Record<string, string> = {
    lunge: "leg press",
    squat: "leg press",
    step: "seated leg extension",
    jump: "cable row"
  };
  const key = Object.keys(map).find((item) => name.toLowerCase().includes(item));
  return key ? map[key] : "seated leg press";
}

export function WorkoutScreen() {
  const templates = useStorage(() => storageService.listWorkoutTemplates(), []);
  const exercises = useStorage(() => storageService.listExercises(), []);
  const sessions = useStorage(() => storageService.listWorkoutSessions(), []);
  const sets = useStorage(() => storageService.listLoggedSets(), []);
  const dailyLogs = useStorage(() => storageService.listDailyLogs(), []);
  const user = useStorage(() => storageService.getCurrentUser(), []);
  const today = isoToday();
  const [drafts, setDrafts] = React.useState<DraftState>({});
  const [sessionId, setSessionId] = React.useState<string | null>(null);
  const [sessionTemplateId, setSessionTemplateId] = React.useState<string | null>(null);
  const [knee, setKnee] = React.useState(0);
  const [back, setBack] = React.useState(0);
  const [swapSuggestion, setSwapSuggestion] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const template = templates.data?.[0];
  const session = sessions.data?.find((item) => item.id === sessionId) ?? sessions.data?.find((item) => item.date === today && item.status !== "completed");
  const activeTemplate = templates.data?.find((item) => item.id === (session?.templateId ?? sessionTemplateId)) ?? template;
  const todayLog = dailyLogs.data?.find((item) => item.date === today);
  const exerciseRows = React.useMemo(() => {
    const ids = activeTemplate?.exerciseIds ?? [];
    return ids
      .map((id) => exercises.data?.find((exercise) => exercise.id === id))
      .filter(Boolean) as NonNullable<typeof exercises.data>[number][];
  }, [activeTemplate, exercises.data]);

  React.useEffect(() => {
    if (!activeTemplate || sessionId) {
      return;
    }
    setSessionTemplateId(activeTemplate.id);
    setDrafts((current) => {
      const next = { ...current };
      for (const exerciseId of activeTemplate.exerciseIds) {
        if (!next[exerciseId]) {
          const lastSet = sets.data?.filter((set) => set.exerciseId === exerciseId).at(-1);
          const suggested = lastSet ? lastSet.weightKg + (lastSet.rpe <= 6 ? 2.5 : 0) : 20;
          next[exerciseId] = { weightKg: String(suggested), reps: String(activeTemplate.defaultReps), rpe: String(activeTemplate.defaultRpe) };
        }
      }
      return next;
    });
  }, [activeTemplate, sessionId, sets.data]);

  async function startSession() {
    if (session) {
      setSessionId(session.id);
      setMessage("Session already started.");
      return session;
    }
    if (!activeTemplate) return;
    setBusy(true);
    try {
      const created = await storageService.createWorkoutSession({
        templateId: activeTemplate.id,
        date: today,
        status: "partial",
        durationMinutes: 0,
        totalVolumeKg: 0,
        notes: ""
      });
      setSessionId(created.id);
      setMessage(`Started ${activeTemplate.name}.`);
      return created;
    } finally {
      setBusy(false);
    }
  }

  React.useEffect(() => {
    if ((knee > 6 || back > 6) && activeTemplate && !swapSuggestion) {
      const firstPainExercise = exerciseRows.find((exercise) => (knee > 6 && exercise.kneeLoadLevel === "high") || (back > 6 && exercise.backLoadLevel === "high"));
      if (!firstPainExercise) {
        return;
      }
      void (async () => {
        const ai = await generatePainSwapSuggestion(
          `Pain: knee ${knee}/10, back ${back}/10. Exercises: ${exerciseRows.map((item) => item.name).join(", ")}`
        );
        setSwapSuggestion(ai || `Knee/back look high. Consider replacing ${firstPainExercise.name} with ${lowKneeAlternative(firstPainExercise.name)} today.`);
      })();
    }
  }, [knee, back, activeTemplate, exerciseRows, swapSuggestion]);

  async function addSet(exerciseId: string) {
    const activeSession =
      (sessionId ? sessions.data?.find((item) => item.id === sessionId) : session) ??
      (await startSession());
    if (!activeSession) return;
    const currentDraft = drafts[exerciseId];
    if (!currentDraft) return;
    setBusy(true);
    try {
      const existingSets = (sets.data ?? []).filter((set) => set.sessionId === activeSession.id);
      const entry = await storageService.addLoggedSet({
        sessionId: activeSession.id,
        exerciseId,
        setNumber: existingSets.length + 1,
        weightKg: Number(currentDraft.weightKg),
        reps: Number(currentDraft.reps),
        rpe: Number(currentDraft.rpe),
        completedAt: new Date().toISOString(),
        source: "manual"
      });
      await storageService.updateWorkoutSession(activeSession.id, {
        totalVolumeKg: (activeSession.totalVolumeKg ?? 0) + entry.weightKg * entry.reps,
        status: "partial",
        kneeDiscomfort: knee || activeSession.kneeDiscomfort,
        backDiscomfort: back || activeSession.backDiscomfort
      });
      setMessage(`Logged set ${entry.setNumber} for ${exerciseRows.find((exercise) => exercise.id === exerciseId)?.name}.`);
      setDrafts((current) => ({
        ...current,
        [exerciseId]: {
          ...current[exerciseId],
          weightKg: String(Number(current[exerciseId]?.weightKg ?? 0) + (Number(current[exerciseId]?.rpe ?? 0) <= 6 ? 2.5 : 0))
        }
      }));
    } finally {
      setBusy(false);
    }
  }

  async function completeSession() {
    const activeSession = sessionId ? sessions.data?.find((item) => item.id === sessionId) : session;
    if (!activeSession) return;
    setBusy(true);
    try {
      await storageService.updateWorkoutSession(activeSession.id, {
        status: "completed",
        durationMinutes: Math.max(20, activeSession.durationMinutes ?? 0),
        kneeDiscomfort: knee || activeSession.kneeDiscomfort,
        backDiscomfort: back || activeSession.backDiscomfort
      });
      for (const exerciseId of activeTemplate?.exerciseIds ?? []) {
        const exerciseSets = (sets.data ?? []).filter((set) => set.sessionId === activeSession.id && set.exerciseId === exerciseId);
        const last = exerciseSets.at(-1);
        if (last) {
          await appendExerciseHistoryMemory({
            exerciseId,
            exerciseName: exerciseRows.find((exercise) => exercise.id === exerciseId)?.name ?? "Exercise",
            lastWeight: last.weightKg,
            lastReps: last.reps,
            lastRpe: last.rpe,
            trend: exerciseSets.length > 1 && last.weightKg >= exerciseSets[0].weightKg ? "increasing" : "stable",
            sessionsLogged: exerciseSets.length,
            personalBest: Math.max(...exerciseSets.map((set) => set.weightKg)),
            weekNumber: user.data?.currentPhaseWeek ?? 1
          });
        }
      }
      setMessage("Workout complete and memory updated.");
    } finally {
      setBusy(false);
    }
  }

  const activeSession = sessionId ? sessions.data?.find((item) => item.id === sessionId) : session;
  const activeSets = (sets.data ?? []).filter((set) => set.sessionId === activeSession?.id);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">Today&apos;s session</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{activeTemplate?.name ?? "Workout"}</h1>
        </div>
        <Badge variant="ai" className="gap-1">
          <Dumbbell size={12} />
          {activeSession ? "Active" : "Ready"}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Session start</CardTitle>
          <CardDescription>Quick pain check before logging sets.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span>Knees today {knee}/10</span>
              <span>Back today {back}/10</span>
            </div>
            <input className="w-full" type="range" min="0" max="10" value={knee} onChange={(event) => setKnee(Number(event.target.value))} />
            <input className="mt-2 w-full" type="range" min="0" max="10" value={back} onChange={(event) => setBack(Number(event.target.value))} />
          </div>
          <Button className="w-full" onClick={() => void startSession()} disabled={busy || Boolean(activeSession)}>
            {activeSession ? "Session started" : "Start Workout"} <ChevronRight size={16} />
          </Button>
          {swapSuggestion && (
            <div className="rounded-2xl border border-ai/20 bg-ai/10 p-3 text-sm text-ai">
              <Sparkles size={14} className="mr-1 inline" />
              {swapSuggestion}
            </div>
          )}
          {message && (
            <div className="rounded-2xl border border-success/20 bg-success/10 p-3 text-sm text-success">
              {message}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="space-y-3">
        {exerciseRows.map((exercise) => {
          const setsForExercise = activeSets.filter((set) => set.exerciseId === exercise.id);
          const lastSet = (sets.data ?? []).filter((set) => set.exerciseId === exercise.id).at(-1);
          const suggested = lastSet ? lastSet.weightKg + (lastSet.rpe <= 6 ? 2.5 : 0) : Number(drafts[exercise.id]?.weightKg ?? 20);
          return (
            <Card key={exercise.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle>{exercise.name}</CardTitle>
                    <CardDescription>{exercise.muscleGroups.join(" • ")}</CardDescription>
                  </div>
                  <Badge variant="ai" className="gap-1">
                    <Sparkles size={12} />
                    AI: {formatNumber(suggested)} kg
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setDrafts((current) => ({
                      ...current,
                      [exercise.id]: {
                        ...current[exercise.id],
                        weightKg: String(suggested)
                      }
                    }))}
                  >
                    Use suggestion
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setDrafts((current) => ({
                        ...current,
                        [exercise.id]: {
                          weightKg: String(suggested),
                          reps: String(activeTemplate?.defaultReps ?? 10),
                          rpe: String(activeTemplate?.defaultRpe ?? 7)
                        }
                      }))
                    }
                  >
                    Prefill row
                  </Button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    type="number"
                    value={drafts[exercise.id]?.weightKg ?? ""}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [exercise.id]: {
                          ...current[exercise.id],
                          weightKg: event.target.value
                        }
                      }))
                    }
                    placeholder="kg"
                  />
                  <Input
                    type="number"
                    value={drafts[exercise.id]?.reps ?? ""}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [exercise.id]: {
                          ...current[exercise.id],
                          reps: event.target.value
                        }
                      }))
                    }
                    placeholder="reps"
                  />
                  <Input
                    type="number"
                    value={drafts[exercise.id]?.rpe ?? ""}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [exercise.id]: {
                          ...current[exercise.id],
                          rpe: event.target.value
                        }
                      }))
                    }
                    placeholder="RPE"
                  />
                </div>
                <div className="flex items-center justify-between text-sm text-muted">
                  <span>{setsForExercise.length} sets logged</span>
                  <span>{exercise.kneeLoadLevel} knee load</span>
                </div>
                <Button className="w-full" onClick={() => void addSet(exercise.id)} disabled={busy}>
                  <Check size={16} />
                  Log set
                </Button>
                {setsForExercise.length > 0 && (
                  <div className="space-y-2 rounded-2xl border border-border bg-black/5 p-3 dark:bg-white/5">
                    {setsForExercise.map((set) => (
                      <div key={set.id} className="flex items-center justify-between text-sm">
                        <span>Set {set.setNumber}</span>
                        <span>{set.weightKg}kg × {set.reps} @ RPE {set.rpe}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Finish session</CardTitle>
          <CardDescription>Totals are written before this sheet closes.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between text-sm text-muted">
            <span>Total sets</span>
            <span>{activeSets.length}</span>
          </div>
          <div className="flex items-center justify-between text-sm text-muted">
            <span>Total volume</span>
            <span>{formatNumber(activeSets.reduce((sum, set) => sum + set.weightKg * set.reps, 0))} kg</span>
          </div>
          <Button className="w-full" onClick={() => void completeSession()} disabled={busy || !activeSession}>
            Done
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
