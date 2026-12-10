import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { ShellSkeleton } from "@/components/app/shell-skeleton";
import { getCurrentUser } from "@/lib/session";
import { I18nProvider } from "@/components/app/i18n";
import { asLocale, DICTS } from "@/lib/i18n/dict";
import { ViewAsBanner } from "@/components/account/view-as";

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

  const d = DICTS[asLocale(me.user.locale)];
  return (
    <I18nProvider locale={asLocale(me.user.locale)} timeZone={me.user.timezone}>
      <AppShell
        variant="portal"
        role={me.user.clientRole ?? ""}
        identity={{ orgCode: me.organization.code, title: me.organization.name, subtitle: d.roles[me.user.clientRole ?? ""] }}
        user={{ name: me.user.name, email: me.user.email, avatarUrl: me.user.avatarUrl }}
        banner={me.user.viewAs && <ViewAsBanner name={me.user.name} org={me.organization.name} byName={me.user.viewAs.byName} />}
      >
        {children}
      </AppShell>
    </I18nProvider>
  );
}
