import { Suspense } from "react";
import Link from "next/link";
import { Inbox, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ListFilters, ListSkeleton, Pagination, TicketRows, ViewTabs } from "@/components/tickets/ticket-list";
import { apiListQuery, readParams } from "@/lib/ticket-params";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { Tr } from "@/components/app/i18n";
import { ListShortcuts } from "@/components/tickets/shortcuts";
import type { Label, ProductOption, TicketCounts, TicketList } from "@/lib/tickets";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Inbox", "Inbox");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function InboxPage({ searchParams }: Props) {
  return (
    <PageBody>
      <PageHeader
        title="Inbox"
        description={<Tr k="internal.inboxDescription" />}
        actions={
          <Button asChild>
            <Link href="/internal/tiket/baru">
              <Plus />
              <Tr k="internal.newTicket" />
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
  const [list, c, products, labels] = await Promise.all([
    apiGet<TicketList>(`/tickets${apiListQuery(params)}`),
    apiGet<TicketCounts>("/tickets/counts"),
    apiGet<{ items: ProductOption[] }>("/tickets/products"),
    apiGet<{ items: Label[] }>("/labels"),
  ]);
  const { d } = await getI18n();
  const filtered = !!(params.q || params.product || params.priority || params.label);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <ViewTabs
        basePath="/internal"
        params={params}
        views={[
          { key: "open", label: d.internal.viewAllOpen, count: c.open },
          { key: "assigned:me", label: d.internal.viewMine, count: c.mine, assigned: "me" },
          { key: "assigned:none", label: d.internal.unassigned, count: c.unassigned, assigned: "none" },
          { key: "waiting", label: d.internal.viewWaitingClient, count: c.waitingOnClient, view: "waiting" },
          { key: "closed", label: d.ticket.viewClosed, view: "closed" },
          { key: "all", label: d.ticket.viewAll, view: "all" },
        ]}
          />
        </div>
        <ListShortcuts nos={list.items.map((t) => t.ticketNo)} />
      </div>
      <ListFilters basePath="/internal" params={params} products={products.items} showPriority labels={labels.items} />
      <TicketRows
        list={list}
        audience="internal"
        hrefBase="/internal/tiket"
        empty={
          <EmptyState
            icon={<Inbox />}
            title={filtered ? d.ticket.noMatch : d.internal.inboxEmpty}
            description={filtered ? d.internal.noMatchHint : d.internal.inboxEmptyHint}
          />
        }
      />
      <Pagination basePath="/internal" params={params} list={list} />
    </div>
  );
}
