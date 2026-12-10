import { Suspense } from "react";
import { PageBody } from "@/components/app/page-header";
import { ClientActions, RatingCard, ReplyComposer } from "@/components/tickets/ticket-actions";
import { ApprovalPanel, EstimateCard } from "@/components/tickets/estimate";
import { SecretsPanel, WatchButton } from "@/components/tickets/workbench";
import { CreatedNotice, DetailSkeleton, InfoPanel, ReportCard, TicketHeader, Timeline } from "@/components/tickets/ticket-view";
import { apiGet } from "@/lib/server-api";
import type { TicketDetail } from "@/lib/tickets";

/** Judul tab = nomor tiket, mis. "UJ-0001 · Helpdesk". */
export async function generateMetadata({ params }: { params: Promise<{ no: string }> }) {
  return { title: decodeURIComponent((await params).no) };
}

type Props = {
  params: Promise<{ no: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function DetailTiketPage(props: Props) {
  return (
    <PageBody>
      <Suspense fallback={<DetailSkeleton />}>
        <Detail {...props} />
      </Suspense>
    </PageBody>
  );
}

async function Detail({ params, searchParams }: Props) {
  const [{ no }, sp] = await Promise.all([params, searchParams]);
  const t = await apiGet<TicketDetail>(`/tickets/${encodeURIComponent(no)}`);
  return (
    <>
      {sp.baru && <CreatedNotice ticketNo={t.ticketNo} />}
      <TicketHeader t={t} audience="client" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          {t.permissions.approve && <ApprovalPanel t={t} />}
          <ClientActions ticketNo={t.ticketNo} status={t.status} permissions={t.permissions} meAffected={t.meAffected} />
          <RatingCard t={t} />
          <EstimateCard t={t} />
          <ReportCard t={t} />
          <Timeline t={t} audience="client" />
          {t.permissions.reply && <ReplyComposer ticketNo={t.ticketNo} canInternal={false} />}
        </div>
        <div className="flex flex-col gap-4">
          <InfoPanel t={t} audience="client" />
          <SecretsPanel t={t} />
          <div className="flex justify-end">
            <WatchButton t={t} />
          </div>
        </div>
      </div>
    </>
  );
}
