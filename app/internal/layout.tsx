import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { ShellSkeleton } from "@/components/app/shell-skeleton";
import { ROLE_LABEL } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";

export default function InternalLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <InternalShell>{children}</InternalShell>
    </Suspense>
  );
}

async function InternalShell({ children }: { children: React.ReactNode }) {
  const me = await getCurrentUser();
  // Klien tidak boleh membuka panel internal. API tetap menolak data internal untuk klien.
  if (me.user.userType !== "internal") redirect("/");

  return (
    <AppShell
      variant="internal"
      role={me.user.internalRole ?? ""}
      identity={{ title: "Panel internal", subtitle: ROLE_LABEL[me.user.internalRole ?? ""] }}
      user={{ name: me.user.name, email: me.user.email, avatarUrl: me.user.avatarUrl }}
    >
      {children}
    </AppShell>
  );
}
