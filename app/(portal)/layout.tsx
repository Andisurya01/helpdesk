import { AppShell } from "@/components/app/app-shell";
import { demoClient } from "@/lib/demo-session";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell variant="portal" role={demoClient.role} identity={demoClient.identity} user={demoClient.user}>
      {children}
    </AppShell>
  );
}
