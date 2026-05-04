import { AppShell } from "@/components/app-shell";
import { WorkoutScreen } from "@/components/workout-screen";

export default function WorkoutPage() {
  return (
    <AppShell activePath="/workout">
      <WorkoutScreen />
    </AppShell>
  );
}
