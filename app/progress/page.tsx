import { AppShell } from "@/components/app-shell";
import { ProgressScreen } from "@/components/progress-screen";

export default function ProgressPage() {
  return (
    <AppShell activePath="/progress">
      <ProgressScreen />
    </AppShell>
  );
}
