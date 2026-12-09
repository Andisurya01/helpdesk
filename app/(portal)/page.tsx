import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Hourglass, Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Banner, Skeleton } from "@/components/ui/feedback";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, MetricCard, PageBody, PageHeader, Section } from "@/components/app/page-header";
import { ListSkeleton, TicketRows } from "@/components/tickets/ticket-list";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import type { ProductOption, TicketCounts, TicketList } from "@/lib/tickets";

export const metadata = { title: "Beranda" };

export default function BerandaPage() {
  return (
    <PageBody>
      <Suspense fallback={<PageHeader title="Beranda" />}>
        <Header />
      </Suspense>

      <Suspense fallback={<Skeleton className="h-20" />}>
        <Summary />
      </Suspense>

      <Section
        title="Update terbaru"
        actions={
          <Button variant="link" asChild>
            <Link href="/tiket">
              Semua tiket
              <ArrowRight />
            </Link>
          </Button>
        }
      >
        <Suspense fallback={<ListSkeleton />}>
          <Recent />
        </Suspense>
      </Section>

      <Suspense fallback={null}>
        <Products />
      </Suspense>
    </PageBody>
  );
}

async function Header() {
  const me = await getCurrentUser();
  return (
    <PageHeader
      title={`Halo, ${me.user.name.split(" ")[0]}`}
      description={me.organization?.name}
      actions={
        me.user.clientRole !== "viewer" && (
          <Button variant="primary" asChild>
            <Link href="/tiket/baru">
              <Plus />
              Laporkan masalah
            </Link>
          </Button>
        )
      }
    />
  );
}

async function Summary() {
  const c = await apiGet<TicketCounts>("/tickets/counts");
  return (
    <div className="flex flex-col gap-4">
      {c.waitingOnClient > 0 && (
        <Banner variant="attention">
          <Hourglass />
          <span className="flex-1">{c.waitingOnClient} tiket menunggu tindakan Anda.</span>
          <Link href="/tiket?view=waiting" className="font-medium underline underline-offset-4">
            Lihat
          </Link>
        </Banner>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Aktif" value={c.open} mono />
        <MetricCard label="Menunggu Anda" value={c.waitingOnClient} mono />
        <MetricCard label="Sedang dikerjakan" value={c.inProgress} mono />
        <MetricCard label="Selesai bulan ini" value={c.resolvedThisMonth} mono />
      </div>
    </div>
  );
}

async function Recent() {
  const list = await apiGet<TicketList>("/tickets?view=all");
  return (
    <TicketRows
      list={{ ...list, items: list.items.slice(0, 5) }}
      audience="client"
      hrefBase="/tiket"
      empty={<EmptyState icon={<Ticket />} title="Belum ada tiket" description="Laporan yang dikirim tim Anda akan muncul di sini." />}
    />
  );
}

async function Products() {
  const { items } = await apiGet<{ items: ProductOption[] }>("/tickets/products");
  return (
    <Card>
      <CardHeader>
        <CardTitle>Produk Anda</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-fg-2">
        {items.length ? items.map((p) => p.name).join(", ") : "Belum ada produk yang bisa Anda akses."}
      </CardContent>
    </Card>
  );
}
