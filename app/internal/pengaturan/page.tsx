import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { getCurrentUser } from "@/lib/session";
import { pageTitle } from "@/lib/i18n/metadata";
import { getI18n } from "@/lib/i18n/server";
import { Tr } from "@/components/app/i18n";

export const generateMetadata = pageTitle("Pengaturan", "Settings");

type Item = { key: string; href?: string; superAdmin?: boolean };

// Bagian yang belum dibangun tampil sebagai "Menyusul" supaya urutan menunya sudah sesuai rancangan.
// Judul dan keterangan ada di kamus (internal.settingsItems).
const ITEMS: Item[] = [
  { key: "team", href: "/internal/pengaturan/tim", superAdmin: true },
  { key: "sla", href: "/internal/pengaturan/sla", superAdmin: true },
  { key: "rules", href: "/internal/pengaturan/aturan", superAdmin: true },
  { key: "labels", href: "/internal/pengaturan/label" },
  { key: "integrations", href: "/internal/pengaturan/integrasi", superAdmin: true },
  { key: "audit", superAdmin: true },
  { key: "profile", href: "/internal/pengaturan/profil" },
];

export default function PengaturanPage() {
  return (
    <PageBody className="max-w-3xl">
      <PageHeader title={<Tr k="internal.settings" />} />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <List />
      </Suspense>
    </PageBody>
  );
}

async function List() {
  const [me, { d }] = await Promise.all([getCurrentUser(), getI18n()]);
  const superAdmin = me.user.internalRole === "super_admin";
  const items = ITEMS.filter((i) => superAdmin || !i.superAdmin);
  return (
    <Card className="overflow-hidden">
      {items.map((i) => {
        const [title, description] = d.internal.settingsItems[i.key];
        const body = (
          <>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium">{title}</span>
              <span className="text-xs text-fg-2">{description}</span>
            </div>
            {i.href ? <ChevronRight className="size-4 text-fg-3" /> : <Badge variant="muted">{d.internal.soon}</Badge>}
          </>
        );
        const cls = "flex items-center gap-3 border-b border-line px-4 py-3 text-sm last:border-b-0";
        return i.href ? (
          <Link key={i.key} href={i.href} className={`${cls} hover:bg-hover`}>
            {body}
          </Link>
        ) : (
          <div key={i.key} className={`${cls} text-fg-3`}>
            {body}
          </div>
        );
      })}
    </Card>
  );
}
