import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { ShellSkeleton } from "@/components/app/shell-skeleton";
import { getCurrentUser } from "@/lib/session";
import { I18nProvider } from "@/components/app/i18n";
import { asLocale, DICTS } from "@/lib/i18n/dict";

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

  const d = DICTS[asLocale(me.user.locale)];
  return (
    <I18nProvider locale={asLocale(me.user.locale)} timeZone={me.user.timezone}>
      <AppShell
        variant="internal"
        role={me.user.internalRole ?? ""}
        identity={{ title: d.shell.internalPanel, subtitle: d.roles[me.user.internalRole ?? ""] }}
        user={{ name: me.user.name, email: me.user.email, avatarUrl: me.user.avatarUrl }}
      >
        {children}
      </AppShell>
    </I18nProvider>
  );
}
