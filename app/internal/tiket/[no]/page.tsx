import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageBody } from "@/components/app/page-header";
import { InternalProperties, ReplyComposer } from "@/components/tickets/ticket-actions";
import { CreatedNotice, DetailSkeleton, InfoPanel, ReportCard, TicketHeader, Timeline } from "@/components/tickets/ticket-view";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import type { Option, TicketDetail } from "@/lib/tickets";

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
  const [t, assignees, me] = await Promise.all([
    apiGet<TicketDetail>(path),
    apiGet<{ items: Option[] }>(`${path}/assignees`),
    getCurrentUser(),
  ]);
  return (
    <>
      {sp.baru && <CreatedNotice ticketNo={t.ticketNo} />}
      <TicketHeader t={t} audience="internal" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <ReportCard t={t} />
          <Timeline t={t} audience="internal" />
          {t.permissions.reply && <ReplyComposer
              ticketNo={t.ticketNo}
              canInternal={t.permissions.internalNote}
              people={assignees.items.filter((a) => a.id !== me.user.id)}
            />}
        </div>
        <div className="flex flex-col gap-4 lg:sticky lg:top-4">
          <InternalProperties
            ticketNo={t.ticketNo}
            status={t.status}
            priority={t.priority}
            assigneeId={t.assignee?.id ?? null}
            permissions={t.permissions}
            assignees={assignees.items}
            meId={me.user.id}
          />
          <InfoPanel t={t} audience="internal" />
        </div>
      </div>
    </>
  );
}
