import { Suspense } from "react";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { TicketForm } from "@/components/tickets/ticket-form";
import { apiGet } from "@/lib/server-api";
import type { ProductOption } from "@/lib/tickets";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Buat tiket", "New ticket");

export default function BuatTiketInternalPage() {
  return (
    <PageBody className="max-w-3xl">
      <PageHeader title="Buat tiket" description="Mencatat laporan klien yang masuk lewat WhatsApp, telepon, atau email." />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <FormSection />
      </Suspense>
    </PageBody>
  );
}

async function FormSection() {
  const products = await apiGet<{ items: ProductOption[] }>("/tickets/products");
  return <TicketForm products={products.items} detailBase="/internal/tiket" />;
}
