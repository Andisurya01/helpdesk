import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { ShellSkeleton } from "@/components/app/shell-skeleton";
import { ROLE_LABEL } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <PortalShell>{children}</PortalShell>
    </Suspense>
  );
}

async function PortalShell({ children }: { children: React.ReactNode }) {
  const me = await getCurrentUser();
  // Tim internal tidak memakai portal klien; mereka melihat portal lewat "Lihat sebagai klien".
  if (me.user.userType !== "client" || !me.organization) redirect("/internal");

  return (
    <AppShell
      variant="portal"
      role={me.user.clientRole ?? ""}
      identity={{ orgCode: me.organization.code, title: me.organization.name, subtitle: ROLE_LABEL[me.user.clientRole ?? ""] }}
      user={{ name: me.user.name, email: me.user.email, avatarUrl: me.user.avatarUrl }}
    >
      {children}
    </AppShell>
  );
}
