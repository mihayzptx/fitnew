"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Check, ChevronRight, ShieldAlert, Sparkles } from "lucide-react";
import { validateAnthropicApiKey } from "@/lib/anthropicService";
import { storageService } from "@/lib/storageService";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

type OnboardingData = {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  injuryFlags: "knee" | "back" | "both" | "none";
  apiKey: string;
};

const defaults: OnboardingData = {
  name: "",
  age: 30,
  heightCm: 178,
  weightKg: 94,
  injuryFlags: "both",
  apiKey: ""
};

export function OnboardingFlow({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = React.useState(0);
  const [data, setData] = React.useState<OnboardingData>(defaults);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const injuryOptions: Array<OnboardingData["injuryFlags"]> = ["knee", "back", "both", "none"];

  async function finish() {
    setBusy(true);
    setError(null);
    try {
      await storageService.saveUser({
        name: data.name || "Athlete",
        age: data.age,
        heightCm: data.heightCm,
        weightKg: data.weightKg,
        gender: "prefer_not_to_say",
        trainingLevel: "intermediate",
        goals: ["recomposition", "strength"],
        injuryFlags: data.injuryFlags === "none" ? [] : [data.injuryFlags],
        currentPhaseWeek: 1,
        programStartDate: new Date().toISOString().slice(0, 10)
      });
      if (data.apiKey.trim()) {
        const valid = await validateAnthropicApiKey(data.apiKey.trim());
        if (!valid) {
          setBusy(false);
          setError("That API key did not validate. You can try again or skip it.");
          return;
        }
        await storageService.setSetting("anthropicApiKey", data.apiKey.trim());
      }
      await storageService.setSetting("onboardingComplete", true);
      onComplete();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not finish onboarding");
    } finally {
      setBusy(false);
    }
  }

  const screens = [
    <motion.div key="welcome" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
      <Card>
        <CardHeader>
          <Badge variant="ai" className="w-fit gap-1"><Sparkles size={12} /> Premium recomposition</Badge>
          <CardTitle className="text-3xl">Fitplan</CardTitle>
          <CardDescription>Your 10-week recomposition program, built for one-thumb logging.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button className="w-full" onClick={() => setStep(1)}>
            Let&apos;s Go <ChevronRight size={16} />
          </Button>
          <p className="text-xs text-muted">Local-first storage and invisible AI memory from day one.</p>
        </CardContent>
      </Card>
    </motion.div>,
    <motion.div key="basics" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
      <Card>
        <CardHeader>
          <CardTitle>Your basics</CardTitle>
          <CardDescription>We’ll store these locally and use them to tailor suggestions.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={data.name} onChange={(event) => setData((current) => ({ ...current, name: event.target.value }))} placeholder="Alex" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label htmlFor="age">Age</Label>
              <Input id="age" type="number" value={data.age} onChange={(event) => setData((current) => ({ ...current, age: Number(event.target.value) }))} />
            </div>
            <div>
              <Label htmlFor="height">Height cm</Label>
              <Input id="height" type="number" value={data.heightCm} onChange={(event) => setData((current) => ({ ...current, heightCm: Number(event.target.value) }))} />
            </div>
            <div>
              <Label htmlFor="weight">Weight kg</Label>
              <Input id="weight" type="number" value={data.weightKg} onChange={(event) => setData((current) => ({ ...current, weightKg: Number(event.target.value) }))} />
            </div>
          </div>
          <Button className="w-full" onClick={() => setStep(2)} disabled={!data.name.trim()}>
            Next <ChevronRight size={16} />
          </Button>
        </CardContent>
      </Card>
    </motion.div>,
    <motion.div key="constraints" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
      <Card>
        <CardHeader>
          <CardTitle>Your constraints</CardTitle>
          <CardDescription>Pick the injury pattern that best matches your current situation.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {injuryOptions.map((option) => {
            const active = data.injuryFlags === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setData((current) => ({ ...current, injuryFlags: option }))}
                className={`w-full rounded-2xl border p-4 text-left transition ${active ? "border-accent bg-accent/10" : "border-border bg-surface"}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium capitalize">{option}</span>
                  {active && <Check size={16} className="text-accent" />}
                </div>
              </button>
            );
          })}
          <Button className="w-full" onClick={() => setStep(3)}>
            Next <ChevronRight size={16} />
          </Button>
        </CardContent>
      </Card>
    </motion.div>,
    <motion.div key="ai" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
      <Card>
        <CardHeader>
          <CardTitle>AI setup</CardTitle>
          <CardDescription>Paste your Anthropic key to enable smart suggestions. You can skip this and add it later.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="apiKey">Anthropic API key</Label>
            <Input
              id="apiKey"
              value={data.apiKey}
              onChange={(event) => setData((current) => ({ ...current, apiKey: event.target.value }))}
              placeholder="sk-ant-..."
            />
          </div>
          <Button className="w-full" onClick={() => void finish()} disabled={busy}>
            Start Program
          </Button>
          <Button className="w-full" variant="secondary" onClick={() => setData((current) => ({ ...current, apiKey: "" }))}>
            Skip AI for now
          </Button>
          {error && (
            <div className="rounded-2xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">
              {error}
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-muted">
            <ShieldAlert size={14} />
            Free to get at console.anthropic.com.
          </div>
        </CardContent>
      </Card>
    </motion.div>
  ];

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md items-center px-4 py-6">
      <div className="w-full space-y-4">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>Step {step + 1} of 4</span>
          <span>{Math.round(((step + 1) / 4) * 100)}%</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className={`h-1.5 rounded-full ${index <= step ? "bg-accent" : "bg-border"}`} />
          ))}
        </div>
        {screens[step]}
      </div>
    </div>
  );
}
