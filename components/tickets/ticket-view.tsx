import { ArrowRight, CircleDot, Lock } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/feedback";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PriorityIndicator, StatusBadge, TicketNo } from "@/components/app/ticket-bits";
import { PRIORITY_LABEL, statusDisplay, type Audience, type Priority, type TicketStatus } from "@/lib/ticket-status";
import {
  CANCEL_REASON_LABEL,
  TYPE_LABEL,
  type TicketDetail,
  type TicketEvent,
  type TicketMessage,
} from "@/lib/tickets";
import { cn } from "@/lib/utils";
import { MentionText } from "@/components/tickets/mentions";
import { Time } from "@/components/app/i18n";
import { AttachmentList } from "@/components/tickets/attachments";

export function TicketHeader({ t, audience }: { t: TicketDetail; audience: Audience }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-xs text-fg-2">
        <TicketNo>{t.ticketNo}</TicketNo>
        <span aria-hidden>·</span>
        <span>{audience === "internal" ? `${t.orgCode} · ${t.productName}` : t.productName}</span>
      </div>
      <h1 className="text-xl">{t.title}</h1>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={t.status} audience={audience} />
        <Badge variant="outline">{TYPE_LABEL[t.type]}</Badge>
        <PriorityIndicator priority={t.priority} showLabel />
        {t.environment && <Badge variant="subtle">{t.environment === "production" ? "Production" : "Staging"}</Badge>}
      </div>
    </div>
  );
}

export function ReportCard({ t }: { t: TicketDetail }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2">
        <Avatar name={t.reporter.name} support={t.reporter.support} />
        <span className="text-sm font-medium">{t.reporter.name}</span>
        <span className="text-xs text-fg-3">melaporkan · <Time iso={t.createdAt} /></span>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 text-sm">
        <p className="whitespace-pre-wrap break-words">{t.description}</p>
        <AttachmentList items={t.attachments} />
        {(t.steps || t.expected || t.actual) && (
          <dl className="grid gap-3 border-t border-line pt-3 sm:grid-cols-3">
            {t.steps && <Detail label="Langkah" value={t.steps} />}
            {t.expected && <Detail label="Seharusnya" value={t.expected} />}
            {t.actual && <Detail label="Yang terjadi" value={t.actual} />}
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs text-fg-3">{label}</dt>
      <dd className="whitespace-pre-wrap break-words">{value}</dd>
    </div>
  );
}

type Item = { at: string; kind: "message"; m: TicketMessage } | { at: string; kind: "event"; e: TicketEvent };

/** Percakapan + kejadian sistem, urut waktu. */
export function Timeline({ t, audience }: { t: TicketDetail; audience: Audience }) {
  const items: Item[] = [
    ...t.messages.map((m) => ({ at: m.createdAt, kind: "message" as const, m })),
    ...t.events.filter((e) => e.type !== "created" && eventText(e, audience)).map((e) => ({ at: e.createdAt, kind: "event" as const, e })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  if (items.length === 0) {
    return <p className="px-1 text-sm text-fg-3">Belum ada balasan.</p>;
  }
  return (
    <ol className="flex flex-col gap-3">
      {items.map((it, i) =>
        it.kind === "message" ? (
          <li key={it.m.id}>
            <MessageBubble m={it.m} />
          </li>
        ) : (
          <li key={`e${i}`} className="flex items-center gap-2 px-1 text-xs text-fg-2">
            <CircleDot className="size-3.5 shrink-0 text-fg-3" />
            <span>
              <span className="font-medium text-fg">{it.e.actor?.name ?? "Sistem"}</span> {eventText(it.e, audience)}
            </span>
            <span className="ml-auto shrink-0 text-fg-3"><Time iso={it.e.createdAt} /></span>
          </li>
        ),
      )}
    </ol>
  );
}

function MessageBubble({ m }: { m: TicketMessage }) {
  const internal = m.visibility === "internal";
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg border p-3",
        internal ? "border-dashed border-line-strong bg-sunken" : "border-line bg-surface shadow-xs",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Avatar name={m.author?.name ?? "Sistem"} support={m.author?.support} />
        <span className="text-sm font-medium">{m.author?.name ?? "Sistem"}</span>
        {internal && (
          <Badge variant="outline">
            <Lock />
            Catatan internal
          </Badge>
        )}
        <span className="ml-auto text-xs text-fg-3"><Time iso={m.createdAt} /></span>
      </div>
      {m.body && (
        <p className="whitespace-pre-wrap break-words text-sm">
          <MentionText body={m.body} names={(m.mentions ?? []).map((p) => p.name)} />
        </p>
      )}
      <AttachmentList items={m.attachments ?? []} />
    </div>
  );
}

function eventText(e: TicketEvent, audience: Audience): string | null {
  switch (e.type) {
    case "status_changed": {
      const from = e.old?.status as TicketStatus | undefined;
      const to = e.new?.status as TicketStatus | undefined;
      if (!to) return null;
      const toLabel = statusDisplay(to, audience).label;
      // Klien melihat label gabungan: Baru → Ditinjau sama-sama "Diterima", jadi tidak perlu ditampilkan.
      if (from && statusDisplay(from, audience).label === toLabel) return null;
      const reason = e.new?.reason as string | undefined;
      const why = reason && CANCEL_REASON_LABEL[reason] ? ` (${CANCEL_REASON_LABEL[reason].toLowerCase()})` : "";
      return `mengubah status menjadi ${toLabel}${why}`;
    }
    case "priority_changed": {
      const p = e.new?.priority as Priority | undefined;
      return p ? `mengubah prioritas menjadi ${PRIORITY_LABEL[p].id}` : null;
    }
    case "assigned":
      return e.new?.assigneeId ? "mengubah penanggung jawab" : "melepas penanggung jawab";
    default:
      return null;
  }
}

/** Panel info di samping (atau di bawah pada layar kecil). */
export function InfoPanel({ t, audience }: { t: TicketDetail; audience: Audience }) {
  const internal = audience === "internal";
  const ua = typeof t.clientInfo?.userAgent === "string" ? t.clientInfo.userAgent : null;
  return (
    <Card>
      <CardContent className="py-3">
        <dl className="flex flex-col text-sm">
          {internal && <Row label="PT" value={`${t.orgCode} · ${t.orgName}`} />}
          <Row label="Produk" value={t.productName} />
          <Row label="Jenis" value={TYPE_LABEL[t.type]} />
          <Row label="Pelapor" value={t.reporter.name} />
          <Row label="Dibuat" value=<Time iso={t.createdAt} /> />
          <Row label="Aktivitas terakhir" value=<Time iso={t.lastActivityAt} /> />
          {t.pageUrl && <Row label="Halaman" value={t.pageUrl} />}
          {t.affectedCount > 1 && <Row label="Terdampak" value={`${t.affectedCount} orang`} />}
          {t.resolvedAt && <Row label="Selesai" value=<Time iso={t.resolvedAt} /> />}
          {internal && ua && <Row label="Browser" value={ua} small />}
        </dl>
      </CardContent>
    </Card>
  );
}

function Row({ label, value, small }: { label: string; value: React.ReactNode; small?: boolean }) {
  return (
    <div className="flex gap-3 border-b border-line py-2 last:border-b-0">
      <dt className="w-32 shrink-0 text-fg-2">{label}</dt>
      <dd className={cn("min-w-0 break-words", small && "text-xs text-fg-2")}>{value}</dd>
    </div>
  );
}

/** Pemberitahuan setelah tiket baru terkirim (?baru=1). */
export function CreatedNotice({ ticketNo }: { ticketNo: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-sm">
      <ArrowRight className="size-4" />
      Laporan terkirim dengan nomor <TicketNo className="text-fg">{ticketNo}</TicketNo>. Tim Support akan segera menanggapi.
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-7 w-2/3" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}
