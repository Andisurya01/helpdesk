import { Suspense } from "react";
import Link from "next/link";
import { Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ListFilters, ListSkeleton, Pagination, TicketRows, ViewTabs } from "@/components/tickets/ticket-list";
import { apiListQuery, readParams } from "@/lib/ticket-params";
import { getCurrentUser } from "@/lib/session";
import { getI18n } from "@/lib/i18n/server";
import { Tr } from "@/components/app/i18n";
import { apiGet } from "@/lib/server-api";
import type { ProductOption, TicketCounts, TicketList } from "@/lib/tickets";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Tiket", "Tickets");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function TiketPage({ searchParams }: Props) {
  return (
    <PageBody>
      <PageHeader
        title={<Tr k="ticket.title" />}
        description={<Tr k="ticket.listDescription" />}
        actions={
          <Suspense fallback={null}>
            <NewTicketButton />
          </Suspense>
        }
      />
      <Suspense fallback={<ListSkeleton />}>
        <TicketListSection searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}

/** Pemantau hanya bisa melihat, jadi tombol ini disembunyikan untuknya (server tetap menolak). */
async function NewTicketButton() {
  const me = await getCurrentUser();
  if (me.user.clientRole === "viewer") return null;
  return (
    <Button variant="primary" asChild>
      <Link href="/tiket/baru">
        <Plus />
        <Tr k="ticket.newTitle" />
      </Link>
    </Button>
  );
}

async function TicketListSection({ searchParams }: Props) {
  const params = readParams(await searchParams);
  const [list, counts, products] = await Promise.all([
    apiGet<TicketList>(`/tickets${apiListQuery(params)}`),
    apiGet<TicketCounts>("/tickets/counts"),
    apiGet<{ items: ProductOption[] }>("/tickets/products"),
  ]);
  const { d } = await getI18n();
  const filtered = !!(params.q || params.product);
  return (
    <div className="flex flex-col gap-3">
      <ViewTabs
        basePath="/tiket"
        params={params}
        views={[
          { key: "open", label: d.ticket.viewOpen, count: counts.open },
          { key: "waiting", label: d.ticket.viewWaiting, count: counts.waitingOnClient, view: "waiting" },
          { key: "closed", label: d.ticket.viewClosed, view: "closed" },
          { key: "all", label: d.ticket.viewAll, view: "all" },
        ]}
      />
      <ListFilters basePath="/tiket" params={params} products={products.items} />
      <TicketRows
        list={list}
        audience="client"
        hrefBase="/tiket"
        empty={
          <EmptyState
            icon={<Ticket />}
            title={filtered ? d.ticket.noMatch : d.ticket.emptyList}
            description={filtered ? d.ticket.noMatchHint : d.ticket.emptyListHint}
          />
        }
      />
      <Pagination basePath="/tiket" params={params} list={list} />
    </div>
  );
}
