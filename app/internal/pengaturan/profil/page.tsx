import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader, Section } from "@/components/app/page-header";
import { ProfileForm } from "@/components/account/profile-form";
import { Tr } from "@/components/app/i18n";
import { NotificationPreferences } from "@/components/account/notification-preferences";
import { ChannelSettings, type MyChannels } from "@/components/account/channels";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import type { DigestSetting, NotificationPreference } from "@/lib/notifications";
import { DigestSettings } from "@/components/account/digest-settings";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Profil", "Profile");

export default function ProfilInternalPage() {
  return (
    <PageBody className="max-w-2xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/pengaturan">
          <ArrowLeft />
          <Tr k="internal.settings" />
        </Link>
      </Button>
      <PageHeader title={<Tr k="profile.title" />} />
      <Suspense fallback={<Skeleton className="h-72" />}>
        <Form />
      </Suspense>
      <Section title={<Tr k="notif.prefsTitle" />} description={<Tr k="notif.prefsDescription" />}>
        <Suspense fallback={<Skeleton className="h-64" />}>
          <Preferences />
        </Suspense>
      </Section>
      <Suspense fallback={<Skeleton className="h-40" />}>
        <Digest />
      </Suspense>
      <Section title={<Tr k="channels.title" />} description={<Tr k="channels.description" />}>
        <Suspense fallback={<Skeleton className="h-40" />}>
          <Channels />
        </Suspense>
      </Section>
    </PageBody>
  );
}

async function Form() {
  return <ProfileForm me={await getCurrentUser()} />;
}

async function Channels() {
  const [me, channels] = await Promise.all([getCurrentUser(), apiGet<MyChannels>("/me/channels")]);
  return <ChannelSettings initial={channels} internal={me.user.userType === "internal"} />;
}

async function Preferences() {
  const { items } = await apiGet<{ items: NotificationPreference[] }>("/me/notification-preferences");
  return <NotificationPreferences initial={items} />;
}

/** Ringkasan email: hanya untuk akun yang menerimanya (internal harian, Admin Klien mingguan). */
async function Digest() {
  const [setting, { d }] = await Promise.all([apiGet<DigestSetting>("/me/digest"), getI18n()]);
  if (!setting.kind) return null;
  return (
    <Section
      title={d.digest.title}
      description={setting.kind === "weekly" ? d.digest.descriptionWeekly : d.digest.descriptionDaily}
    >
      <DigestSettings initial={setting} />
    </Section>
  );
}
