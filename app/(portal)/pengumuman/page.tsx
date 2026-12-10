import { Suspense } from "react";
import { Megaphone } from "lucide-react";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { Tr } from "@/components/app/i18n";
import { AnnouncementBanners } from "@/components/announcements/announcement-banner";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import type { ActiveAnnouncement } from "@/lib/announcements";

export const generateMetadata = pageTitle("Pengumuman", "Announcements");

/** Pengumuman yang sedang berlaku untuk produk pengguna (tujuan notifikasi "Pengumuman baru"). */
export default function PengumumanPortalPage() {
  return (
    <PageBody className="max-w-3xl">
      <PageHeader title={<Tr k="ann.title" />} />
      <Suspense fallback={<Skeleton className="h-40" />}>
        <List />
      </Suspense>
    </PageBody>
  );
}

async function List() {
  const [data, { d }] = await Promise.all([apiGet<{ items: ActiveAnnouncement[] }>("/announcements/active"), getI18n()]);
  if (data.items.length === 0) return <EmptyState icon={<Megaphone />} title={d.ann.noneActive} />;
  return <AnnouncementBanners items={data.items} />;
}
