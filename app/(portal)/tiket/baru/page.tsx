import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { TicketForm } from "@/components/tickets/ticket-form";
import { Tr } from "@/components/app/i18n";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import type { ProductOption } from "@/lib/tickets";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Laporkan masalah", "Report a problem");

export default function BuatTiketPage() {
  return (
    <PageBody className="max-w-3xl">
      <PageHeader title={<Tr k="ticket.newTitle" />} description={<Tr k="ticket.newDescription" />} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <FormSection />
      </Suspense>
    </PageBody>
  );
}

async function FormSection() {
  const me = await getCurrentUser();
  if (me.user.clientRole === "viewer") redirect("/tiket");
  const products = await apiGet<{ items: ProductOption[] }>("/tickets/products");
  return <TicketForm products={products.items} detailBase="/tiket" />;
}
