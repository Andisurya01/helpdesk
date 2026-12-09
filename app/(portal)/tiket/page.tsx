import { Suspense } from "react";
import Link from "next/link";
import { Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import {
  apiListQuery,
  ListFilters,
  ListSkeleton,
  Pagination,
  readParams,
  TicketRows,
  ViewTabs,
} from "@/components/tickets/ticket-list";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import type { ProductOption, TicketCounts, TicketList } from "@/lib/tickets";

export const metadata = { title: "Tiket" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function TiketPage({ searchParams }: Props) {
  return (
    <PageBody>
      <PageHeader
        title="Tiket"
        description="Semua laporan perusahaan Anda yang bisa Anda lihat."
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
        Laporkan masalah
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
  const filtered = !!(params.q || params.product);
  return (
    <div className="flex flex-col gap-3">
      <ViewTabs
        basePath="/tiket"
        params={params}
        views={[
          { key: "open", label: "Aktif", count: counts.open },
          { key: "waiting", label: "Perlu tindakan", count: counts.waitingOnClient, view: "waiting" },
          { key: "closed", label: "Selesai", view: "closed" },
          { key: "all", label: "Semua", view: "all" },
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
            title={filtered ? "Tidak ada tiket yang cocok" : "Belum ada tiket di sini"}
            description={filtered ? "Coba kata kunci atau produk lain." : "Laporan yang Anda kirim akan muncul di daftar ini."}
          />
        }
      />
      <Pagination basePath="/tiket" params={params} list={list} />
    </div>
  );
}
