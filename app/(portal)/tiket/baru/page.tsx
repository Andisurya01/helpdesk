import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { TicketForm } from "@/components/tickets/ticket-form";
import { Tr } from "@/components/app/i18n";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import type { ProductOption, TicketDetail } from "@/lib/tickets";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Laporkan masalah", "Report a problem");

type SP = Promise<Record<string, string | string[] | undefined>>;

export default function BuatTiketPage({ searchParams }: { searchParams: SP }) {
  return (
    <PageBody className="max-w-3xl">
      <PageHeader title={<Tr k="ticket.newTitle" />} description={<Tr k="ticket.newDescription" />} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <FormSection searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}

async function FormSection({ searchParams }: { searchParams: SP }) {
  const [me, sp] = await Promise.all([getCurrentUser(), searchParams]);
  if (me.user.clientRole === "viewer") redirect("/tiket");
  const from = typeof sp.lanjutan === "string" ? sp.lanjutan : "";
  const [products, old] = await Promise.all([
    apiGet<{ items: ProductOption[] }>("/tickets/products"),
    from ? apiGet<TicketDetail>(`/tickets/${encodeURIComponent(from)}`).catch(() => null) : null,
  ]);
  const followUp = old ? { ticketNo: old.ticketNo, clientProductId: old.clientProductId, title: old.title } : undefined;
  return <TicketForm products={products.items} detailBase="/tiket" followUp={followUp} />;
}
