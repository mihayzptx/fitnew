import { AppShell } from "@/components/app-shell";
import { NutritionScreen } from "@/components/nutrition-screen";

export default function NutritionPage() {
  return (
    <AppShell activePath="/nutrition">
      <NutritionScreen />
    </AppShell>
  );
}
