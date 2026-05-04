"use client";

import * as React from "react";
import { storageService } from "@/lib/storageService";
import { useStorage } from "@/lib/useStorage";
import { AppShell } from "@/components/app-shell";
import { DashboardScreen } from "@/components/dashboard-screen";
import { OnboardingFlow } from "@/components/onboarding-flow";

export function AppHome() {
  const onboarding = useStorage(() => storageService.getSetting<boolean>("onboardingComplete"), []);
  const user = useStorage(() => storageService.getCurrentUser(), []);
  const [complete, setComplete] = React.useState(false);

  React.useEffect(() => {
    if (onboarding.data === true) {
      setComplete(true);
    }
  }, [onboarding.data]);

  if (onboarding.isLoading || user.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-12 w-12 animate-pulse rounded-2xl bg-accent/15" />
          <p className="text-sm text-muted">Loading your local-first fitness coach...</p>
        </div>
      </div>
    );
  }

  if (!complete || !user.data) {
    return <OnboardingFlow onComplete={() => setComplete(true)} />;
  }

  return (
    <AppShell activePath="/">
      <DashboardScreen />
    </AppShell>
  );
}
