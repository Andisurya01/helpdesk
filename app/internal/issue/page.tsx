import { Suspense } from "react";
import Link from "next/link";
import { Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ListRow } from "@/components/app/list-row";
import { Time, Tr } from "@/components/app/i18n";
import { IssueDialog } from "@/components/tickets/issues";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import { issueQuery, type IssueList } from "@/lib/issues";
import { cn } from "@/lib/utils";

export const generateMetadata = pageTitle("Issue induk", "Parent issues");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function IssuePage(props: Props) {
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
  // Bawaan: issue terbuka. "all" = semua status.
  const status = typeof sp.status === "string" ? sp.status : "open";
  const query = issueQuery({ ...sp, status: status === "all" ? "" : status });
  const [data, { d }] = await Promise.all([apiGet<IssueList>(`/issues${query}`), getI18n()]);
  const x = d.issue;
  const tabs = [
    { key: "open", label: x.status.open },
    { key: "resolved", label: x.status.resolved },
    { key: "all", label: x.filterAll },
  ];
  return (
    <>
      <PageHeader title={<Tr k="issue.title" />} description={<Tr k="issue.description" />} actions={<IssueDialog products={data.products} />} />
      <nav className="flex gap-1 text-sm" aria-label={x.title}>
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/internal/issue?status=${t.key}`}
            aria-current={status === t.key ? "page" : undefined}
            className={cn("rounded-md px-2.5 py-1 text-fg-2 hover:bg-hover", status === t.key && "bg-subtle text-fg")}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {data.items.length === 0 ? (
        <EmptyState icon={<Layers />} title={x.empty} description={x.emptyHint} />
      ) : (
        <Card className="overflow-hidden">
          {data.items.map((i) => (
            <ListRow
              key={i.id}
              title={
                <Link href={`/internal/issue/${i.id}`} className="hover:underline">
                  {i.title}
                </Link>
              }
              subtitle={
                <>
                  {i.productName}
                  {i.orgCodes.length > 0 && ` · ${i.orgCodes.join(", ")}`} · <Time iso={i.updatedAt} format="short" />
                </>
              }
              meta={
                <>
                  <span className="text-fg-2 sm:w-36 sm:text-right">{x.tickets(i.ticketCount, i.openCount)}</span>
                  <Badge variant={i.status === "open" ? "outline" : "muted"}>{x.status[i.status]}</Badge>
                </>
              }
            />
          ))}
        </Card>
      )}
    </>
  );
}
