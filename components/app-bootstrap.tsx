"use client";

import * as React from "react";
import { storageService } from "@/lib/storageService";
import { buildSeedPayload } from "@/lib/seed";

export function AppBootstrap({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      try {
        await storageService.ensureReady();
        await storageService.healthCheck();
        if (!cancelled) {
          setReady(true);
        }
        void storageService.seedIfEmpty(buildSeedPayload()).catch((cause) => {
          if (!cancelled) {
            setError(cause instanceof Error ? cause.message : "Seed data failed");
          }
        });
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "App bootstrap failed");
        }
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6 text-center">
        <div className="max-w-sm">
          <p className="text-sm font-medium text-danger">Storage bootstrap failed</p>
          <p className="mt-2 text-sm text-muted">{error}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-12 w-12 animate-pulse rounded-2xl bg-accent/15" />
          <p className="text-sm text-muted">Preparing local storage and seed data...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
