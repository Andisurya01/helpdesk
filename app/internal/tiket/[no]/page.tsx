import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageBody } from "@/components/app/page-header";
import { InternalProperties, ReplyComposer } from "@/components/tickets/ticket-actions";
import { EstimateCard, EstimateForm } from "@/components/tickets/estimate";
import { CreatedNotice, DetailSkeleton, InfoPanel, ReportCard, SlaPanel, TicketHeader, Timeline } from "@/components/tickets/ticket-view";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import type { Label, Option, ReplyTemplate, TicketDetail } from "@/lib/tickets";
import { SecretsPanel, WorkPanel } from "@/components/tickets/workbench";
import { RelationsPanel } from "@/components/tickets/issues";
import { TicketReleasePanel } from "@/components/tickets/releases";
import { GitPanel } from "@/components/tickets/git";
import { MakeArticle } from "@/components/kb/make-article";
import type { IssueList } from "@/lib/issues";
import { DetailShortcuts } from "@/components/tickets/shortcuts";

/** Judul tab = nomor tiket, mis. "UJ-0001 · Helpdesk". */
export async function generateMetadata({ params }: { params: Promise<{ no: string }> }) {
  return { title: decodeURIComponent((await params).no) };
}

type Props = {
  params: Promise<{ no: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function DetailTiketInternalPage(props: Props) {
  return (
    <PageBody>
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal">
          <ArrowLeft />
          Inbox
        </Link>
      </Button>
      <Suspense fallback={<DetailSkeleton />}>
        <Detail {...props} />
      </Suspense>
    </PageBody>
  );
}

async function Detail({ params, searchParams }: Props) {
  const [{ no }, sp] = await Promise.all([params, searchParams]);
  const path = `/tickets/${encodeURIComponent(no)}`;
  const [t, assignees, me, labels, templates] = await Promise.all([
    apiGet<TicketDetail>(path),
    apiGet<{ items: Option[] }>(`${path}/assignees`),
    getCurrentUser(),
    apiGet<{ items: Label[] }>("/labels"),
    apiGet<{ items: ReplyTemplate[] }>("/templates"),
  ]);
  const usable = templates.items.filter((x) => !x.productId || x.productId === t.productId);
  // Issue terbuka untuk produk tiket ini (pilihan di panel relasi).
  // Issue terbuka dan rilis yang belum terpasang untuk produk tiket ini (pilihan di panel samping).
  const [issues, releases] = await Promise.all([
    t.permissions.issue && t.productId
      ? apiGet<IssueList>(`/issues?status=open&productId=${encodeURIComponent(t.productId)}`)
      : { items: [], products: [] },
    t.permissions.release ? apiGet<{ items: Option[] }>(`${path}/releases`) : { items: [] },
  ]);
  return (
    <>
      <div className="-mt-4 flex items-center justify-end gap-2">
        <DetailShortcuts
          ticketNo={t.ticketNo}
          meId={me.user.id}
          assigneeId={t.assignee?.id ?? null}
          canTake={t.permissions.assign && assignees.items.some((a) => a.id === me.user.id)}
          canReply={t.permissions.reply}
          canNote={t.permissions.internalNote}
        />
      </div>
      {sp.baru && <CreatedNotice ticketNo={t.ticketNo} />}
      <TicketHeader t={t} audience="internal" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          {t.permissions.estimate && <EstimateForm t={t} />}
          <ReportCard t={t} />
          <Timeline t={t} audience="internal" />
          {t.permissions.reply && <ReplyComposer
              ticketNo={t.ticketNo}
              canInternal={t.permissions.internalNote}
              people={assignees.items.filter((a) => a.id !== me.user.id)}
              templates={usable}
              reporterLocale={t.reporterLocale}
              transitions={t.permissions.transitions}
            />}
        </div>
        <div className="flex flex-col gap-4">
          <InternalProperties
            ticketNo={t.ticketNo}
            status={t.status}
            priority={t.priority}
            assigneeId={t.assignee?.id ?? null}
            permissions={t.permissions}
            assignees={assignees.items}
            meId={me.user.id}
          />
          <WorkPanel t={t} allLabels={labels.items} meId={me.user.id} superAdmin={me.user.internalRole === "super_admin"} />
          <RelationsPanel t={t} openIssues={issues.items} />
          <TicketReleasePanel t={t} options={releases.items} />
          <GitPanel t={t} />
          {t.status === "resolved" && <MakeArticle ticketNo={t.ticketNo} />}
          <SecretsPanel t={t} />
          <EstimateCard t={t} />
          <SlaPanel t={t} />
          <InfoPanel t={t} audience="internal" />
        </div>
      </div>
    </>
  );
}
