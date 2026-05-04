"use client";

import * as React from "react";
import { Download, KeyRound, RotateCcw, ShieldAlert, SlidersHorizontal, Upload, Zap } from "lucide-react";
import { validateAnthropicApiKey } from "@/lib/anthropicService";
import { storageService } from "@/lib/storageService";
import { useStorage } from "@/lib/useStorage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SettingsScreen() {
  const user = useStorage(() => storageService.getCurrentUser(), []);
  const settings = useStorage(() => storageService.getSettings(), []);
  const logs = useStorage(() => storageService.listNlLogs(20), []);
  const [form, setForm] = React.useState({
    name: "",
    age: 30,
    heightCm: 178,
    weightKg: 94,
    programStartDate: new Date().toISOString().slice(0, 10)
  });
  const [apiKey, setApiKey] = React.useState("");
  const [aiEnabled, setAiEnabled] = React.useState(true);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (user.data) {
      setForm({
        name: user.data.name,
        age: user.data.age,
        heightCm: user.data.heightCm,
        weightKg: user.data.weightKg,
        programStartDate: user.data.programStartDate
      });
    }
  }, [user.data]);

  React.useEffect(() => {
    const api = settings.data?.find((item) => item.key === "anthropicApiKey")?.value;
    const enabled = settings.data?.find((item) => item.key === "aiSuggestionsEnabled")?.value;
    setApiKey(String(api ?? ""));
    setAiEnabled(Boolean(enabled ?? true));
  }, [settings.data]);

  async function saveProfile() {
    if (!user.data) return;
    setBusy(true);
    setError(null);
    try {
      await storageService.saveUser({
        ...user.data,
        name: form.name,
        age: Number(form.age),
        heightCm: Number(form.heightCm),
        weightKg: Number(form.weightKg),
        programStartDate: form.programStartDate
      });
      setMessage("Profile saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save profile");
    } finally {
      setBusy(false);
    }
  }

  async function saveAiSettings() {
    setBusy(true);
    setError(null);
    try {
      if (apiKey.trim()) {
        const valid = await validateAnthropicApiKey(apiKey.trim());
        if (!valid) {
          setError("Invalid Anthropic API key.");
          return;
        }
        await storageService.setSetting("anthropicApiKey", apiKey.trim());
      } else {
        await storageService.deleteSetting("anthropicApiKey");
      }
      await storageService.setSetting("aiSuggestionsEnabled", aiEnabled);
      setMessage("AI settings saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save AI settings");
    } finally {
      setBusy(false);
    }
  }

  async function exportData() {
    const payload = await storageService.exportAllData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `fitplan-export-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function importData(file: File | null) {
    if (!file) return;
    const payload = JSON.parse(await file.text());
    await storageService.importAllData(payload);
    setMessage("Import complete.");
    window.location.reload();
  }

  async function resetApp() {
    const confirmed = window.confirm("Reset the app and delete all local data?");
    if (!confirmed) return;
    await storageService.resetApp();
    window.location.reload();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">Account and controls</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Settings</h1>
        </div>
        <Badge variant="ai" className="gap-1">
          <SlidersHorizontal size={12} />
          Control room
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Save your user data locally before anything else changes.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label>Name</Label>
            <Input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label>Age</Label>
              <Input type="number" value={form.age} onChange={(event) => setForm((current) => ({ ...current, age: Number(event.target.value) }))} />
            </div>
            <div>
              <Label>Height cm</Label>
              <Input type="number" value={form.heightCm} onChange={(event) => setForm((current) => ({ ...current, heightCm: Number(event.target.value) }))} />
            </div>
            <div>
              <Label>Weight kg</Label>
              <Input type="number" value={form.weightKg} onChange={(event) => setForm((current) => ({ ...current, weightKg: Number(event.target.value) }))} />
            </div>
          </div>
          <div>
            <Label>Program start date</Label>
            <Input type="date" value={form.programStartDate} onChange={(event) => setForm((current) => ({ ...current, programStartDate: event.target.value }))} />
          </div>
          <Button onClick={() => void saveProfile()} disabled={busy}>Save Profile</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>AI</CardTitle>
          <CardDescription>API key management and suggestion toggle.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label>Anthropic API key</Label>
            <Input value={apiKey} type="password" onChange={(event) => setApiKey(event.target.value)} placeholder="sk-ant-..." />
          </div>
          <label className="flex items-center justify-between rounded-2xl border border-border p-3">
            <span>AI suggestions</span>
            <input type="checkbox" checked={aiEnabled} onChange={(event) => setAiEnabled(event.target.checked)} />
          </label>
          <Button onClick={() => void saveAiSettings()} disabled={busy}>
            <KeyRound size={16} />
            Save AI settings
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data</CardTitle>
          <CardDescription>Export, import, and reset with explicit confirmation.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-2">
          <Button variant="secondary" onClick={() => void exportData()}>
            <Download size={16} />
            Export full DB
          </Button>
          <label className="cursor-pointer">
            <div className="rounded-2xl border border-border bg-surface px-4 py-3 text-sm">
              <Upload size={16} className="mr-2 inline" />
              Import JSON
            </div>
            <input
              className="hidden"
              type="file"
              accept="application/json"
              onChange={(event) => void importData(event.target.files?.[0] ?? null)}
            />
          </label>
          <Button variant="danger" onClick={() => void resetApp()}>
            <RotateCcw size={16} />
            Reset App
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>NL log history</CardTitle>
          <CardDescription>Last 20 parsed entries and what got written.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {logs.data?.map((entry) => (
            <div key={entry.id} className="rounded-2xl border border-border p-3 text-sm">
              <p className="font-medium">{entry.rawInput}</p>
              <p className="mt-1 text-muted">
                {entry.parsedType} • confidence {Math.round(entry.confidence * 100)}% • {entry.accepted ? "accepted" : "rejected"}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      {message && <div className="rounded-2xl border border-success/20 bg-success/10 p-3 text-sm text-success">{message}</div>}
      {error && (
        <div className="rounded-2xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">
          <ShieldAlert size={14} className="mr-1 inline" />
          {error}
        </div>
      )}
    </div>
  );
}
