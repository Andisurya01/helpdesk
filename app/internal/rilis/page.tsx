import { Suspense } from "react";
import Link from "next/link";
import { Rocket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ListRow } from "@/components/app/list-row";
import { Time, Tr } from "@/components/app/i18n";
import { ReleaseDialog } from "@/components/tickets/releases";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import { issueQuery } from "@/lib/issues";
import type { ReleaseList } from "@/lib/releases";
import { cn } from "@/lib/utils";

export const generateMetadata = pageTitle("Rilis", "Releases");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function RilisPage(props: Props) {
  return (
    <PageBody className="max-w-5xl">
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content {...props} />
      </Suspense>
    </PageBody>
  );
}

async function Content({ searchParams }: Props) {
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "all";
  // Penyaring sama dengan halaman issue (status, productId, q).
  const query = issueQuery({ ...sp, status: status === "all" ? "" : status });
  const [data, { d }] = await Promise.all([apiGet<ReleaseList>(`/releases${query}`), getI18n()]);
  const x = d.release;
  const tabs = [
    { key: "all", label: x.filterAll },
    { key: "planned", label: x.status.planned },
    { key: "staging", label: x.status.staging },
    { key: "released", label: x.status.released },
  ];
  return (
    <>
      <PageHeader title={<Tr k="release.title" />} description={<Tr k="release.description" />} actions={<ReleaseDialog products={data.products} />} />
      <nav className="flex flex-wrap gap-1 text-sm" aria-label={x.title}>
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/internal/rilis?status=${t.key}`}
            aria-current={status === t.key ? "page" : undefined}
            className={cn("rounded-md px-2.5 py-1 text-fg-2 hover:bg-hover", status === t.key && "bg-subtle text-fg")}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {data.items.length === 0 ? (
        <EmptyState icon={<Rocket />} title={x.empty} description={x.emptyHint} />
      ) : (
        <Card className="overflow-hidden">
          {data.items.map((r) => (
            <ListRow
              key={r.id}
              title={
                <Link href={`/internal/rilis/${r.id}`} className="hover:underline">
                  <span className="font-mono">{r.version}</span> <span className="text-fg-2">· {r.productName}</span>
                </Link>
              }
              subtitle={
                <>
                  {r.createdBy} · <Time iso={r.updatedAt} format="short" />
                </>
              }
              meta={
                <>
                  <span className="text-fg-2 sm:w-52 sm:text-right">{x.counts(r.ticketCount, r.deployCount)}</span>
                  <Badge variant={r.status === "released" ? "muted" : "outline"}>{x.status[r.status]}</Badge>
                </>
              }
            />
          ))}
        </Card>
      )}
    </>
  );
}
