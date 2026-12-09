import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, CircleAlert, CircleCheck, Package, Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState, MetricCard, PageBody, PageHeader, Section } from "@/components/app/page-header";
import { ListSkeleton, TicketRows } from "@/components/tickets/ticket-list";
import { TicketNo } from "@/components/app/ticket-bits";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import type { ClientHome } from "@/lib/dashboard";
import type { TicketCounts, TicketList } from "@/lib/tickets";
import type { TicketStatus } from "@/lib/ticket-status";

export const metadata = { title: "Beranda" };

export default function BerandaPage() {
  return (
    <PageBody>
      <Suspense fallback={<PageHeader title="Beranda" />}>
        <Header />
      </Suspense>

      <Suspense fallback={<Skeleton className="h-40" />}>
        <Home />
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

      <Suspense fallback={<Skeleton className="h-20" />}>
        <Summary />
      </Suspense>
    </PageBody>
  );
}

/** Sapaan menurut jam di WIB (zona per user menyusul di tahap dua bahasa). */
function greeting(now: Date) {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Jakarta" }).format(now));
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

async function Header() {
  const me = await getCurrentUser();
  await connection(); // sapaan tergantung jam saat ini, jadi dirender per permintaan
  return (
    <PageHeader
      title={`${greeting(new Date())}, ${me.user.name.split(" ")[0]}`}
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

const ACTION: Partial<Record<TicketStatus, { reason: string; button: string }>> = {
  need_info: { reason: "Tim Support menunggu jawaban Anda", button: "Jawab" },
  ready_for_uat: { reason: "Perbaikan selesai, silakan dicek", button: "Cek hasil" },
  awaiting_approval: { reason: "Estimasi menunggu persetujuan Anda", button: "Tinjau" },
};

async function Home() {
  const h = await apiGet<ClientHome>("/dashboard/home");
  return (
    <div className="flex flex-col gap-6">
      {h.actions.length > 0 && (
        <section aria-labelledby="perlu-tindakan" className="flex flex-col gap-3 rounded-lg bg-primary p-4 text-on-primary">
          <h2 id="perlu-tindakan" className="text-md font-medium">
            Perlu tindakan Anda
          </h2>
          <ul className="flex flex-col divide-y divide-[color-mix(in_srgb,var(--on-primary)_15%,transparent)]">
            {h.actions.map((a) => {
              const act = ACTION[a.status];
              return (
                <li key={a.ticketNo} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm">
                      <TicketNo className="mr-2 text-on-primary opacity-70">{a.ticketNo}</TicketNo>
                      {a.title}
                    </span>
                    <span className="text-xs opacity-70">{act?.reason}</span>
                  </div>
                  <Button size="sm" className="border-on-primary bg-on-primary text-primary hover:opacity-90" asChild>
                    <Link href={`/tiket/${encodeURIComponent(a.ticketNo)}`}>
                      {act?.button ?? "Buka"}
                      <ArrowRight />
                    </Link>
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Section title="Produk">
        {h.products.length === 0 ? (
          <EmptyState icon={<Package />} title="Belum ada produk" description="Produk yang bisa Anda akses akan muncul di sini." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {h.products.map((p) => (
              <div key={p.id} className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-xs">
                <div className="flex items-start gap-2">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{p.name}</span>
                    <span className="text-xs text-fg-3">{p.version ? `Versi ${p.version}` : "Versi belum dicatat"}</span>
                  </div>
                  {p.outage ? (
                    <Badge variant="solid">
                      <CircleAlert />
                      Gangguan
                    </Badge>
                  ) : (
                    <Badge>
                      <CircleCheck />
                      Normal
                    </Badge>
                  )}
                </div>
                <div className="flex gap-4 text-sm">
                  <Link href={`/tiket?product=${p.id}`} className="hover:underline">
                    <span className="font-mono tabular">{p.active}</span> <span className="text-fg-2">tiket aktif</span>
                  </Link>
                  {p.waiting > 0 && (
                    <span>
                      <span className="font-mono tabular">{p.waiting}</span> <span className="text-fg-2">menunggu Anda</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

async function Summary() {
  const c = await apiGet<TicketCounts>("/tickets/counts");
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <MetricCard label="Aktif" value={c.open} mono />
      <MetricCard label="Menunggu tim Anda" value={c.waitingOnClient} mono />
      <MetricCard label="Sedang dikerjakan" value={c.inProgress} mono />
      <MetricCard label="Selesai bulan ini" value={c.resolvedThisMonth} mono />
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
