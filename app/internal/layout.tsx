import { AppShell } from "@/components/app/app-shell";
import { demoInternal } from "@/lib/demo-session";

export default function InternalLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell variant="internal" role={demoInternal.role} identity={demoInternal.identity} user={demoInternal.user}>
      {children}
    </AppShell>
  );
}
