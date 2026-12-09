import { Suspense } from "react";
import Link from "next/link";
import { Building2, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ListSkeleton } from "@/components/tickets/ticket-list";
import { requireSuperAdmin } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { ORG_STATUS_LABEL, type OrgSummary } from "@/lib/admin";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Klien", "Clients");

export default function KlienPage() {
  return (
    <PageBody>
      <PageHeader
        title="Klien"
        description="PT yang memakai produk Anda, beserta produk dan akun penggunanya."
        actions={
          <Button variant="primary" asChild>
            <Link href="/internal/klien/baru">
              <Plus />
              Tambah PT
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<ListSkeleton />}>
        <OrgList />
      </Suspense>
    </PageBody>
  );
}

async function OrgList() {
  await requireSuperAdmin();
  const { items } = await apiGet<{ items: OrgSummary[] }>("/admin/organizations");
  if (items.length === 0) {
    return <EmptyState icon={<Building2 />} title="Belum ada PT" description="Tambahkan PT klien pertama Anda." />;
  }
  return (
    <Card className="overflow-hidden">
      <div className="hidden grid-cols-[72px_1fr_90px_110px_90px_90px] gap-3 border-b border-line bg-sunken px-3 py-2 text-xs text-fg-2 md:grid">
        <span>Kode</span>
        <span>Nama</span>
        <span className="text-right">Produk</span>
        <span className="text-right">Akun</span>
        <span className="text-right">Tiket aktif</span>
        <span>Status</span>
      </div>
      {items.map((o) => (
        <Link
          key={o.id}
          href={`/internal/klien/${o.id}`}
          className="grid grid-cols-[72px_1fr_auto] items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2.5 text-sm last:border-b-0 hover:bg-hover md:grid-cols-[72px_1fr_90px_110px_90px_90px]"
        >
          <span className="font-mono text-xs tabular text-fg-2">{o.code}</span>
          <span className="truncate font-medium">{o.name}</span>
          <span className="hidden text-right tabular md:block">{o.productCount}</span>
          <span className="hidden text-right tabular md:block">
            {o.userCount}
            {o.maxUsers ? <span className="text-fg-3">/{o.maxUsers}</span> : null}
          </span>
          <span className="hidden text-right tabular md:block">{o.openTickets}</span>
          <span>
            <Badge variant={o.status === "active" ? "subtle" : o.status === "locked" ? "solid" : "muted"}>{ORG_STATUS_LABEL[o.status]}</Badge>
          </span>
        </Link>
      ))}
    </Card>
  );
}
