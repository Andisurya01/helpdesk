import { Suspense } from "react";
import Link from "next/link";
import { Inbox, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ListFilters, ListSkeleton, Pagination, TicketRows, ViewTabs } from "@/components/tickets/ticket-list";
import { apiListQuery, readParams } from "@/lib/ticket-params";
import { apiGet } from "@/lib/server-api";
import type { ProductOption, TicketCounts, TicketList } from "@/lib/tickets";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Inbox", "Inbox");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function InboxPage({ searchParams }: Props) {
  return (
    <PageBody>
      <PageHeader
        title="Inbox"
        description="Tiket dari PT dan produk yang Anda tangani. Darurat dan yang paling lama di atas."
        actions={
          <Button asChild>
            <Link href="/internal/tiket/baru">
              <Plus />
              Buat tiket
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<ListSkeleton />}>
        <InboxList searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}

async function InboxList({ searchParams }: Props) {
  const params = readParams(await searchParams);
  const [list, c, products] = await Promise.all([
    apiGet<TicketList>(`/tickets${apiListQuery(params)}`),
    apiGet<TicketCounts>("/tickets/counts"),
    apiGet<{ items: ProductOption[] }>("/tickets/products"),
  ]);
  const filtered = !!(params.q || params.product || params.priority);
  return (
    <div className="flex flex-col gap-3">
      <ViewTabs
        basePath="/internal"
        params={params}
        views={[
          { key: "open", label: "Semua aktif", count: c.open },
          { key: "assigned:me", label: "Milik saya", count: c.mine, assigned: "me" },
          { key: "assigned:none", label: "Belum di-assign", count: c.unassigned, assigned: "none" },
          { key: "waiting", label: "Menunggu klien", count: c.waitingOnClient, view: "waiting" },
          { key: "closed", label: "Selesai", view: "closed" },
          { key: "all", label: "Semua", view: "all" },
        ]}
      />
      <ListFilters basePath="/internal" params={params} products={products.items} showPriority />
      <TicketRows
        list={list}
        audience="internal"
        hrefBase="/internal/tiket"
        empty={
          <EmptyState
            icon={<Inbox />}
            title={filtered ? "Tidak ada tiket yang cocok" : "Inbox kosong"}
            description={filtered ? "Ubah kata kunci atau filter." : "Tidak ada tiket di tampilan ini."}
          />
        }
      />
      <Pagination basePath="/internal" params={params} list={list} />
    </div>
  );
}
