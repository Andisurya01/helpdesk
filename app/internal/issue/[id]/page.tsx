import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader, Section } from "@/components/app/page-header";
import { ListRow } from "@/components/app/list-row";
import { Time, Tr } from "@/components/app/i18n";
import { StatusBadge, TicketNo } from "@/components/app/ticket-bits";
import { IssueActions, LinkIssueTicket, UnlinkIssueTicket } from "@/components/tickets/issues";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import type { IssueDetail } from "@/lib/issues";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const i = await apiGet<IssueDetail>(`/issues/${encodeURIComponent((await params).id)}`).catch(() => null);
  return { title: i?.title ?? "Issue" };
}

type Props = { params: Promise<{ id: string }> };

export default function IssueDetailPage(props: Props) {
  return (
    <PageBody className="max-w-5xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/issue">
          <ArrowLeft />
          <Tr k="issue.back" />
        </Link>
      </Button>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content {...props} />
      </Suspense>
    </PageBody>
  );
}

async function Content({ params }: Props) {
  const { id } = await params;
  const [i, { d }] = await Promise.all([apiGet<IssueDetail>(`/issues/${encodeURIComponent(id)}`), getI18n()]);
  const x = d.issue;
  return (
    <>
      <PageHeader
        title={i.title}
        description={
          <>
            {i.productName} · {x.createdBy(i.createdBy)} · <Time iso={i.createdAt} />
            {i.resolvedAt && i.resolvedBy && (
              <>
                {" · "}
                {x.resolvedBy(i.resolvedBy)} <Time iso={i.resolvedAt} />
              </>
            )}
          </>
        }
        actions={<Badge variant={i.status === "open" ? "outline" : "muted"}>{x.status[i.status]}</Badge>}
      />
      <IssueActions issue={i} />
      {i.description && (
        <Card>
          <CardContent className="py-3">
            <p className="whitespace-pre-wrap break-words text-sm">{i.description}</p>
          </CardContent>
        </Card>
      )}
      <Section title={x.linked} description={x.tickets(i.ticketCount, i.openCount)}>
        {i.tickets.length === 0 ? (
          <p className="text-sm text-fg-3">{x.noTickets}</p>
        ) : (
          <Card className="overflow-hidden">
            {i.tickets.map((t) => (
              <ListRow
                key={t.ticketNo}
                title={
                  <Link href={`/internal/tiket/${t.ticketNo}`} className="hover:underline">
                    <TicketNo>{t.ticketNo}</TicketNo> {t.title}
                  </Link>
                }
                subtitle={`${t.orgCode} · ${t.orgName}`}
                meta={<StatusBadge status={t.status} audience="internal" />}
                action={<UnlinkIssueTicket issueId={i.id} ticketNo={t.ticketNo} />}
              />
            ))}
          </Card>
        )}
        {i.hiddenCount > 0 && <p className="text-xs text-fg-3">{x.hidden(i.hiddenCount)}</p>}
        {i.status === "open" && (
          <div className="max-w-md">
            <LinkIssueTicket issueId={i.id} />
          </div>
        )}
      </Section>
    </>
  );
}
