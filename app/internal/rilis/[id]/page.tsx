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
import { AddReleaseTicket, DeployButton, ReleaseActions, RemoveReleaseTicket } from "@/components/tickets/releases";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import type { ReleaseDetail } from "@/lib/releases";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const r = await apiGet<ReleaseDetail>(`/releases/${encodeURIComponent((await params).id)}`).catch(() => null);
  return { title: r ? `${r.version} · ${r.productName}` : "Rilis" };
}

type Props = { params: Promise<{ id: string }> };

export default function RilisDetailPage(props: Props) {
  return (
    <PageBody className="max-w-5xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/rilis">
          <ArrowLeft />
          <Tr k="release.back" />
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
  const [r, { d, locale }] = await Promise.all([apiGet<ReleaseDetail>(`/releases/${encodeURIComponent(id)}`), getI18n()]);
  const x = d.release;
  const notes = [
    { label: x.notesId, text: r.notesId },
    { label: x.notesEn, text: r.notesEn },
  ].filter((n) => n.text);
  if (locale === "en") notes.reverse();
  return (
    <>
      <PageHeader
        title={<span className="font-mono">{r.version}</span>}
        description={
          <>
            {r.productName} · {r.createdBy} · <Time iso={r.createdAt} />
          </>
        }
        actions={<Badge variant={r.status === "released" ? "muted" : "outline"}>{x.status[r.status]}</Badge>}
      />
      <ReleaseActions release={r} />
      {notes.length > 0 && (
        <Card>
          <CardContent className="flex flex-col gap-3 py-3">
            {notes.map((n) => (
              <div key={n.label}>
                <p className="text-xs text-fg-3">{n.label}</p>
                <p className="whitespace-pre-wrap break-words text-sm">{n.text}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Section title={x.targets} description={x.targetsHint}>
        {r.targets.length === 0 ? (
          <p className="text-sm text-fg-3">{x.noTargets}</p>
        ) : (
          <Card className="overflow-hidden">
            {r.targets.map((t) => (
              <ListRow
                key={t.clientProductId}
                title={`${t.orgCode} · ${t.orgName}`}
                subtitle={
                  t.deployedAt ? (
                    <>
                      {x.deployedAt} <Time iso={t.deployedAt} />
                      {t.deployedBy && ` · ${t.deployedBy}`}
                    </>
                  ) : t.installedVersion ? (
                    x.installed(t.installedVersion)
                  ) : (
                    x.notInstalled
                  )
                }
                meta={<span className="text-fg-2">{x.ticketsAt(t.ticketCount)}</span>}
                action={t.deployedAt ? <Badge variant="muted">{x.status.released}</Badge> : <DeployButton releaseId={r.id} target={t} />}
              />
            ))}
          </Card>
        )}
      </Section>

      <Section title={x.tickets} description={x.counts(r.ticketCount, r.deployCount)}>
        {r.tickets.length === 0 ? (
          <p className="text-sm text-fg-3">{x.noTickets}</p>
        ) : (
          <Card className="overflow-hidden">
            {r.tickets.map((t) => (
              <ListRow
                key={t.ticketNo}
                title={
                  <Link href={`/internal/tiket/${t.ticketNo}`} className="hover:underline">
                    <TicketNo>{t.ticketNo}</TicketNo> {t.title}
                  </Link>
                }
                subtitle={t.deployedAt ? x.inProduction(r.version) : t.orgCode}
                meta={<StatusBadge status={t.status} audience="internal" />}
                action={t.deployedAt ? undefined : <RemoveReleaseTicket releaseId={r.id} ticketNo={t.ticketNo} />}
              />
            ))}
          </Card>
        )}
        {r.hiddenCount > 0 && <p className="text-xs text-fg-3">{x.hidden(r.hiddenCount)}</p>}
        <div className="max-w-md">
          <AddReleaseTicket releaseId={r.id} />
        </div>
      </Section>
    </>
  );
}
