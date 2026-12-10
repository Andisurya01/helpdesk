import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, ExternalLink, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState, PageBody, PageHeader, Section } from "@/components/app/page-header";
import { Time, Tr } from "@/components/app/i18n";
import { StatusBadge, TicketNo } from "@/components/app/ticket-bits";
import { KBCardRows } from "@/components/kb/kb-bits";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import type { ChangelogProduct } from "@/lib/releases";
import type { KBGroup } from "@/lib/kb";
import { cn } from "@/lib/utils";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const load = async (id: string) =>
  (await apiGet<{ items: ChangelogProduct[] }>(`/changelog?clientProductId=${encodeURIComponent(id)}`)).items[0];

export async function generateMetadata({ params }: Props) {
  const p = await load((await params).id).catch(() => null);
  return { title: p?.productName ?? "Produk" };
}

/** Changelog satu produk: rilis yang sudah terpasang di PT pengguna, dalam bahasa pengguna. */
export default function ProdukDetailPage(props: Props) {
  return (
    <PageBody className="max-w-3xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/produk">
          <ArrowLeft />
          <Tr k="release.productsTitle" />
        </Link>
      </Button>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content {...props} />
      </Suspense>
    </PageBody>
  );
}

async function Content({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const help = sp.tab === "bantuan";
  const [p, { d }, kb] = await Promise.all([
    load(id),
    getI18n(),
    help ? apiGet<{ groups: KBGroup[] }>(`/kb?clientProductId=${encodeURIComponent(id)}`) : null,
  ]);
  const x = d.release;
  const tabs = [
    { key: "", label: d.kb.tabChangelog },
    { key: "bantuan", label: d.kb.tabHelp },
  ];
  return (
    <>
      <PageHeader
        title={p.productName}
        description={
          <>
            {p.installedVersion ? x.installed(p.installedVersion) : x.notInstalled}
            {p.goLiveDate && ` · ${x.goLive} ${p.goLiveDate}`}
          </>
        }
        actions={
          p.productionUrl && (
            <Button size="sm" asChild>
              <a href={p.productionUrl} target="_blank" rel="noreferrer">
                <ExternalLink />
                {x.open}
              </a>
            </Button>
          )
        }
      />
      <nav className="flex flex-wrap gap-1 text-sm" aria-label={p.productName}>
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.key ? `/produk/${id}?tab=${t.key}` : `/produk/${id}`}
            aria-current={(help ? "bantuan" : "") === t.key ? "page" : undefined}
            className={cn("rounded-md px-2.5 py-1 text-fg-2 hover:bg-hover", (help ? "bantuan" : "") === t.key && "bg-subtle text-fg")}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {kb ? (
        kb.groups.length === 0 ? (
          <EmptyState icon={<BookOpen />} title={d.kb.productEmpty} />
        ) : (
          <KBCardRows items={kb.groups.flatMap((g) => g.items)} />
        )
      ) : (
      <Section title={x.changelog} description={x.changelogHint}>
        {p.releases.length === 0 ? (
          <EmptyState icon={<History />} title={x.noChangelog} />
        ) : (
          <ol className="flex flex-col gap-3">
            {p.releases.map((r) => (
              <li key={r.version}>
                <Card>
                  <CardContent className="flex flex-col gap-2 py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-mono font-medium">{r.version}</span>
                      <span className="text-xs text-fg-3">
                        <Time iso={r.deployedAt} />
                      </span>
                    </div>
                    {r.notes && <p className="whitespace-pre-wrap break-words text-sm">{r.notes}</p>}
                    {r.tickets.length > 0 && (
                      <div className="flex flex-col gap-1 border-t border-line pt-2">
                        <p className="text-xs text-fg-3">{x.yourTickets}</p>
                        {r.tickets.map((t) => (
                          <Link key={t.ticketNo} href={`/tiket/${t.ticketNo}`} className="flex items-center gap-2 text-sm hover:underline">
                            <TicketNo>{t.ticketNo}</TicketNo>
                            <span className="min-w-0 flex-1 truncate">{t.title}</span>
                            <StatusBadge status={t.status} audience="client" />
                          </Link>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
        )}
      </Section>
      )}
    </>
  );
}
