import { AppShell } from "@/components/app-shell";
import { CheckInScreen } from "@/components/checkin-screen";

export default function CheckInPage() {
  return (
    <AppShell activePath="/">
      <CheckInScreen />
    </AppShell>
  );
}
