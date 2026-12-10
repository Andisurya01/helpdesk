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
import { getI18n } from "@/lib/i18n/server";
import { Tr } from "@/components/app/i18n";
import type { Dict } from "@/lib/i18n/dict";
import { apiGet } from "@/lib/server-api";
import type { ClientHome } from "@/lib/dashboard";
import { formatDay, quotaLevel, quotaLine, type ContractInfo } from "@/lib/contracts";
import type { TicketCounts, TicketList } from "@/lib/tickets";
import type { TicketStatus } from "@/lib/ticket-status";
import { pageTitle } from "@/lib/i18n/metadata";
import { AnnouncementBanners } from "@/components/announcements/announcement-banner";
import type { ActiveAnnouncement } from "@/lib/announcements";

export const generateMetadata = pageTitle("Beranda", "Home");

export default function BerandaPage() {
  return (
    <PageBody>
      <Suspense fallback={<PageHeader title={<Tr k="home.title" />} />}>
        <Header />
      </Suspense>

      <Suspense fallback={<Skeleton className="h-40" />}>
        <Home />
      </Suspense>

      <Section
        title={<Tr k="home.recent" />}
        actions={
          <Button variant="link" asChild>
            <Link href="/tiket">
              <Tr k="home.allTickets" />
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

/** Sapaan menurut jam di zona waktu user. */
function greeting(h: number, d: Dict) {
  if (h < 11) return d.home.morning;
  if (h < 15) return d.home.afternoon;
  if (h < 18) return d.home.evening;
  return d.home.night;
}

async function Header() {
  const me = await getCurrentUser();
  const { d, fmt } = await getI18n();
  await connection(); // sapaan tergantung jam saat ini, jadi dirender per permintaan
  return (
    <PageHeader
      title={`${greeting(fmt.hour(new Date()), d)}, ${me.user.name.split(" ")[0]}`}
      description={me.organization?.name}
      actions={
        me.user.clientRole !== "viewer" && (
          <Button variant="primary" asChild>
            <Link href="/tiket/baru">
              <Plus />
              {d.home.report}
            </Link>
          </Button>
        )
      }
    />
  );
}

function actions(d: Dict): Partial<Record<TicketStatus, { reason: string; button: string }>> {
  return {
    need_info: { reason: d.home.reasonReply, button: d.home.buttonReply },
    ready_for_uat: { reason: d.home.reasonVerify, button: d.home.buttonVerify },
    awaiting_approval: { reason: d.home.reasonApprove, button: d.home.buttonApprove },
  };
}

async function Home() {
  const [h, ann, { d, locale }] = await Promise.all([
    apiGet<ClientHome>("/dashboard/home"),
    apiGet<{ items: ActiveAnnouncement[] }>("/announcements/active"),
    getI18n(),
  ]);
  const ACTION = actions(d);
  return (
    <div className="flex flex-col gap-6">
      <AnnouncementBanners items={ann.items} />
      {h.actions.length > 0 && (
        <section aria-labelledby="perlu-tindakan" className="flex flex-col gap-3 rounded-lg bg-primary p-4 text-on-primary">
          <h2 id="perlu-tindakan" className="text-md font-medium">
            {d.home.needsAction}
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
                      {act?.button ?? d.common.open}
                      <ArrowRight />
                    </Link>
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Section title={d.home.products}>
        {h.products.length === 0 ? (
          <EmptyState icon={<Package />} title={d.home.noProducts} description={d.home.noProductsHint} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {h.products.map((p) => (
              <div key={p.id} className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-xs">
                <div className="flex items-start gap-2">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{p.name}</span>
                    <span className="text-xs text-fg-3">{p.version ? d.home.version(p.version) : d.home.noVersion}</span>
                  </div>
                  {p.outage ? (
                    <Badge variant="solid">
                      <CircleAlert />
                      {d.home.outage}
                    </Badge>
                  ) : (
                    <Badge>
                      <CircleCheck />
                      {d.home.normal}
                    </Badge>
                  )}
                </div>
                <div className="flex gap-4 text-sm">
                  <Link href={`/tiket?product=${p.id}`} className="hover:underline">
                    <span className="font-mono tabular">{p.active}</span> <span className="text-fg-2">{d.home.activeTickets}</span>
                  </Link>
                  {p.waiting > 0 && (
                    <span>
                      <span className="font-mono tabular">{p.waiting}</span> <span className="text-fg-2">{d.home.waitingYou}</span>
                    </span>
                  )}
                </div>
                {p.contract && <ContractLine c={p.contract} d={d} locale={locale} />}
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

/** Kontrak aktif dan pemakaian kuota (hanya dikirim API untuk Admin Klien). */
function ContractLine({ c, d, locale }: { c: ContractInfo; d: Dict; locale: string }) {
  const level = quotaLevel(c);
  return (
    <div className="flex flex-col gap-1 border-t border-line pt-2 text-xs text-fg-2">
      <span>
        {d.contract.kinds[c.kind]} · {d.contract.until(formatDay(c.endsOn, locale))}
      </span>
      {quotaLine(c, d) && (
        <span className="flex flex-wrap items-center gap-1.5">
          {quotaLine(c, d)}
          {level === "low" && <Badge variant="outline">{d.quota.low}</Badge>}
          {level === "out" && <Badge variant="solid">{d.quota.out}</Badge>}
        </span>
      )}
    </div>
  );
}

async function Summary() {
  const [c, { d }] = await Promise.all([apiGet<TicketCounts>("/tickets/counts"), getI18n()]);
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <MetricCard label={d.home.mActive} value={c.open} mono />
      <MetricCard label={d.home.mWaiting} value={c.waitingOnClient} mono />
      <MetricCard label={d.home.mInProgress} value={c.inProgress} mono />
      <MetricCard label={d.home.mResolvedMonth} value={c.resolvedThisMonth} mono />
    </div>
  );
}

async function Recent() {
  const [list, { d }] = await Promise.all([apiGet<TicketList>("/tickets?view=all"), getI18n()]);
  return (
    <TicketRows
      list={{ ...list, items: list.items.slice(0, 5) }}
      audience="client"
      hrefBase="/tiket"
      empty={<EmptyState icon={<Ticket />} title={d.home.noTickets} description={d.home.noTicketsHint} />}
    />
  );
}
