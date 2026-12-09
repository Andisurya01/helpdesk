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
import type { OrgSummary } from "@/lib/admin";
import { getI18n } from "@/lib/i18n/server";
import { Tr } from "@/components/app/i18n";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Klien", "Clients");

export default function KlienPage() {
  return (
    <PageBody>
      <PageHeader
        title={<Tr k="internal.clients" />}
        description={<Tr k="internal.clientsDescription" />}
        actions={
          <Button variant="primary" asChild>
            <Link href="/internal/klien/baru">
              <Plus />
              <Tr k="internal.addOrg" />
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
  const [{ items }, { d }] = await Promise.all([apiGet<{ items: OrgSummary[] }>("/admin/organizations"), getI18n()]);
  const x = d.internal;
  if (items.length === 0) {
    return <EmptyState icon={<Building2 />} title={x.noOrgsYet} description={x.noOrgsYetHint} />;
  }
  return (
    <Card className="overflow-hidden">
      <div className="hidden grid-cols-[72px_1fr_90px_110px_90px_90px] gap-3 border-b border-line bg-sunken px-3 py-2 text-xs text-fg-2 md:grid">
        <span>{x.code}</span>
        <span>{x.name}</span>
        <span className="text-right">{x.products}</span>
        <span className="text-right">{x.accounts}</span>
        <span className="text-right">{x.open}</span>
        <span>{x.status}</span>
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
            <Badge variant={o.status === "active" ? "subtle" : o.status === "locked" ? "solid" : "muted"}>{x.orgStatus[o.status]}</Badge>
          </span>
        </Link>
      ))}
    </Card>
  );
}
