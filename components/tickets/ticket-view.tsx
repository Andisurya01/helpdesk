"use client";

import Link from "next/link";
import { ArrowRight, CircleDot, Lock } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/feedback";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PriorityIndicator, SlaBadge, StatusBadge, TicketNo } from "@/components/app/ticket-bits";
import { formatDay, formatRupiah, quotaLine } from "@/lib/contracts";
import { PRIORITY_LABEL, statusDisplay, type Audience, type Locale, type Priority, type TicketStatus } from "@/lib/ticket-status";
import {
  type Person,
  type TicketDetail,
  type TicketEvent,
  type TicketMessage,
} from "@/lib/tickets";
import { cn } from "@/lib/utils";
import { MentionText } from "@/components/tickets/mentions";
import { Time, useI18n } from "@/components/app/i18n";
import type { Dict } from "@/lib/i18n/dict";
import { AttachmentList } from "@/components/tickets/attachments";
import { SourceBadge, WidgetInfo } from "@/components/tickets/widget-info";
import { GitMessage } from "@/components/tickets/git";

export function TicketHeader({ t, audience }: { t: TicketDetail; audience: Audience }) {
  const { d } = useI18n();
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
        <Badge variant="outline">{d.ticket.type[t.type]}</Badge>
        <SourceBadge source={t.source} />
        <PriorityIndicator priority={t.priority} showLabel />
        {t.environment && <Badge variant="subtle">{t.environment === "production" ? "Production" : "Staging"}</Badge>}
        {audience === "internal" && t.sla && <SlaBadge sla={t.sla} />}
        {audience === "internal" && t.outOfContract && (
          <Badge variant="outline" title={d.contract.outOfContractHint}>
            {d.contract.outOfContract}
          </Badge>
        )}
      </div>
    </div>
  );
}

export function ReportCard({ t }: { t: TicketDetail }) {
  const { d, locale, fmt } = useI18n();
  const customValue = (c: TicketDetail["customFields"][number]) =>
    c.type === "date" ? fmt.shortDate(`${c.value}T00:00:00`) : c.type === "number" ? Number(c.value).toLocaleString(locale === "en" ? "en-US" : "id-ID") : String(c.value);
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2">
        <Avatar name={t.reporter.name} support={t.reporter.support} />
        <span className="text-sm font-medium">{displayName(t.reporter, d)}</span>
        <span className="text-xs text-fg-3">{d.ticket.reported} · <Time iso={t.createdAt} /></span>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 text-sm">
        <p className="whitespace-pre-wrap break-words">{t.description}</p>
        <AttachmentList items={t.attachments} />
        {(t.steps || t.expected || t.actual) && (
          <dl className="grid gap-3 border-t border-line pt-3 sm:grid-cols-3">
            {t.steps && <Detail label={d.ticket.steps} value={t.steps} />}
            {t.expected && <Detail label={d.ticket.expected} value={t.expected} />}
            {t.actual && <Detail label={d.ticket.actual} value={t.actual} />}
          </dl>
        )}
        {t.customFields.length > 0 && (
          <dl className="grid gap-3 border-t border-line pt-3 sm:grid-cols-3">
            {t.customFields.map((c) => (
              <Detail key={c.key} label={locale === "en" ? c.labelEn : c.labelId} value={customValue(c)} />
            ))}
          </dl>
        )}
        <WidgetInfo t={t} />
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

/** Klien melihat semua orang internal sebagai satu nama ("Tim Support"), diterjemahkan di sini. */
function displayName(p: Person | null | undefined, d: Dict) {
  if (!p) return d.ticket.system;
  return p.support && !p.id ? d.ticket.support : p.name;
}

type Item = { at: string; kind: "message"; m: TicketMessage } | { at: string; kind: "event"; e: TicketEvent };

/** Percakapan + kejadian sistem, urut waktu. */
export function Timeline({ t, audience }: { t: TicketDetail; audience: Audience }) {
  const { d, locale } = useI18n();
  const eventText = (e: TicketEvent) => describeEvent(e, audience, d, locale);
  const items: Item[] = [
    ...t.messages.map((m) => ({ at: m.createdAt, kind: "message" as const, m })),
    ...t.events.filter((e) => e.type !== "created" && eventText(e)).map((e) => ({ at: e.createdAt, kind: "event" as const, e })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  if (items.length === 0) {
    return <p className="px-1 text-sm text-fg-3">{d.ticket.noReplies}</p>;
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
              <span className="font-medium text-fg">{displayName(it.e.actor, d)}</span> {eventText(it.e)}
            </span>
            <span className="ml-auto shrink-0 text-fg-3"><Time iso={it.e.createdAt} /></span>
          </li>
        ),
      )}
    </ol>
  );
}

function MessageBubble({ m }: { m: TicketMessage }) {
  const { d } = useI18n();
  if (m.kind === "git" && m.git) return <GitMessage git={m.git} createdAt={m.createdAt} />;
  const internal = m.visibility === "internal";
  const author = m.kind === "auto_reply" ? d.slaUi.autoReply : displayName(m.author, d);
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg border p-3",
        internal ? "border-dashed border-line-strong bg-sunken" : "border-line bg-surface shadow-xs",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Avatar name={author} support={m.author?.support ?? m.kind === "auto_reply"} />
        <span className="text-sm font-medium">{author}</span>
        {internal && (
          <Badge variant="outline">
            <Lock />
            {d.ticket.internalNote}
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

function describeEvent(e: TicketEvent, audience: Audience, d: Dict, locale: Locale): string | null {
  switch (e.type) {
    case "status_changed": {
      const from = e.old?.status as TicketStatus | undefined;
      const to = e.new?.status as TicketStatus | undefined;
      if (!to) return null;
      const toLabel = statusDisplay(to, audience, locale).label;
      // Klien melihat label gabungan: Baru → Ditinjau sama-sama "Diterima", jadi tidak perlu ditampilkan.
      if (from && statusDisplay(from, audience, locale).label === toLabel) return null;
      const reason = e.new?.reason as string | undefined;
      const why = reason && d.ticket.cancelReason[reason] ? ` (${d.ticket.cancelReason[reason].toLowerCase()})` : "";
      return d.ticket.evStatus(toLabel + why);
    }
    case "priority_changed": {
      const p = e.new?.priority as Priority | undefined;
      return p ? d.ticket.evPriority(PRIORITY_LABEL[p][locale]) : null;
    }
    case "assigned":
      return e.new?.assigneeId ? d.ticket.evAssigned : d.ticket.evUnassigned;
    case "labels_changed":
      return d.work.evLabels;
    case "secret_added":
      return d.secret.evAdded;
    case "affected":
      return d.similar.evAffected;
    case "rated":
      return d.followUp.evRated;
    case "estimated":
      return d.estimate.evEstimated;
    case "approved":
      return d.estimate.evApproved;
    case "rejected":
      return d.estimate.evRejected;
    case "issue_linked":
      return d.issue.evLinked(String(e.new?.title ?? ""));
    case "issue_unlinked":
      return d.issue.evUnlinked(String(e.old?.title ?? ""));
    case "linked":
      return d.rel.evLinked(String(e.new?.ticketNo ?? ""));
    case "unlinked":
      return d.rel.evUnlinked(String(e.new?.ticketNo ?? ""));
    case "merged_into":
      return d.rel.evMergedInto(String(e.new?.ticketNo ?? ""));
    case "release_changed":
      return d.release.evChanged(String(e.old?.version ?? ""), String(e.new?.version ?? ""));
    case "deployed":
      return d.release.evDeployed(String(e.new?.version ?? ""));
    case "merged_from":
      return d.rel.evMergedFrom(String(e.new?.ticketNo ?? ""));
    default:
      return null;
  }
}

/** Panel info di samping (atau di bawah pada layar kecil). */
export function InfoPanel({ t, audience }: { t: TicketDetail; audience: Audience }) {
  const { d, locale } = useI18n();
  const c = t.contract;
  const quota = c ? quotaLine(c, d) : null;
  const internal = audience === "internal";
  const ua = typeof t.clientInfo?.userAgent === "string" ? t.clientInfo.userAgent : null;
  return (
    <Card>
      <CardContent className="py-3">
        <dl className="flex flex-col text-sm">
          {internal && <Row label={d.ticket.org} value={`${t.orgCode} · ${t.orgName}`} />}
          <Row label={d.ticket.product} value={t.productName} />
          <Row label={d.ticket.kind} value={d.ticket.type[t.type]} />
          <Row label={d.ticket.reporter} value={displayName(t.reporter, d)} />
          <Row label={d.ticket.created} value=<Time iso={t.createdAt} /> />
          <Row label={d.ticket.lastActivity} value=<Time iso={t.lastActivityAt} /> />
          {t.pageUrl && <Row label={d.ticket.page} value={t.pageUrl} />}
          {t.affectedCount > 1 && <Row label={d.ticket.affected} value={d.ticket.affectedPeople(t.affectedCount)} />}
          {t.resolvedAt && <Row label={d.ticket.resolved} value=<Time iso={t.resolvedAt} /> />}
          {internal && ua && t.source !== "widget" && <Row label={d.ticket.browser} value={ua} small />}
          {c && (
            <Row
              label={d.contract.title}
              value={
                <span className="flex flex-col gap-0.5">
                  <span>
                    {d.contract.kinds[c.kind]} · {d.contract.until(formatDay(c.endsOn, locale))}
                  </span>
                  <span className="text-xs text-fg-2">
                    {quota ??
                      (c.revisionMode === "paid" && c.rateAmount != null
                        ? d.contract.rateLine(formatRupiah(c.rateAmount, locale), d.contract.units[c.rateUnit ?? "hour"])
                        : d.contract.modes[c.revisionMode])}
                  </span>
                </span>
              }
            />
          )}
          {internal && t.outOfHours && <Row label={d.slaUi.title} value={d.slaUi.outOfHours} small />}
          {internal && t.rating && (
            <Row
              label={d.followUp.rating}
              value={
                <span className="flex flex-col gap-0.5">
                  <span>{t.rating.value === "up" ? `👍 ${d.followUp.up}` : `👎 ${d.followUp.down}`}</span>
                  {t.rating.comment && <span className="text-xs text-fg-2">{t.rating.comment}</span>}
                </span>
              }
            />
          )}
          {t.release && (
            <Row
              label={d.release.panel}
              value={
                t.release.deployedAt ? (
                  <span className="flex flex-col gap-0.5">
                    <span>{d.release.inProduction(t.release.version)}</span>
                    <span className="text-xs text-fg-2">
                      <Time iso={t.release.deployedAt} />
                    </span>
                  </span>
                ) : (
                  `${t.release.version}${t.release.status ? ` · ${d.release.status[t.release.status]}` : ""}`
                )
              }
            />
          )}
          {t.mergedInto && (
            <Row
              label={d.rel.mergedInto}
              value={
                <Link href={`${internal ? "/internal/tiket" : "/tiket"}/${t.mergedInto.ticketNo}`} className="hover:underline">
                  <TicketNo>{t.mergedInto.ticketNo}</TicketNo> <span className="text-xs">{t.mergedInto.title}</span>
                </Link>
              }
            />
          )}
          {t.mergedFrom && t.mergedFrom.length > 0 && (
            <Row
              label={d.rel.mergedFrom}
              value={
                <span className="flex flex-col gap-1">
                  {t.mergedFrom.map((m) => (
                    <Link key={m.ticketNo} href={`${internal ? "/internal/tiket" : "/tiket"}/${m.ticketNo}`} className="hover:underline">
                      <TicketNo>{m.ticketNo}</TicketNo> <span className="text-xs">{m.title}</span>
                    </Link>
                  ))}
                </span>
              }
            />
          )}
          {t.links.length > 0 && (
            <Row
              label={d.followUp.links}
              value={
                <span className="flex flex-col gap-1">
                  {t.links.map((l) => (
                    <Link key={l.kind + l.ticketNo} href={`${internal ? "/internal/tiket" : "/tiket"}/${l.ticketNo}`} className="hover:underline">
                      <span className="text-xs text-fg-2">{d.followUp.kinds[l.kind]} </span>
                      <TicketNo>{l.ticketNo}</TicketNo> <span className="text-xs">{l.title}</span>
                    </Link>
                  ))}
                </span>
              }
            />
          )}
        </dl>
      </CardContent>
    </Card>
  );
}

/** Rincian SLA di panel samping (internal). */
export function SlaPanel({ t }: { t: TicketDetail }) {
  const { d } = useI18n();
  const s = t.sla;
  if (!s) return null;
  const line = (due: string, done: string | null, breached: boolean, open: boolean) => (
    <span className="flex flex-col gap-0.5">
      <span className="tabular">
        {d.slaUi.dueAt} <Time iso={due} />
      </span>
      <span className="text-xs text-fg-2">
        {done ? (
          <>
            {d.slaUi.respondedAt} <Time iso={done} /> · {breached ? d.slaUi.missed : d.slaUi.met}
          </>
        ) : breached ? (
          d.slaUi.missed
        ) : open ? null : (
          d.slaUi.met
        )}
      </span>
    </span>
  );
  const closed = t.status === "resolved" || t.status === "cancelled";
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 py-3">
        <span className="text-sm font-medium">{d.slaUi.title}</span>
        <SlaBadge sla={s} />
      </CardHeader>
      <CardContent className="pb-3">
        <dl className="flex flex-col text-sm">
          <Row label={d.slaUi.firstResponse} value={line(s.firstResponseDueAt, s.firstRespondedAt, s.firstResponseBreached, true)} />
          <Row label={d.slaUi.resolution} value={line(s.resolutionDueAt, null, s.resolutionBreached, !closed)} />
        </dl>
        {s.state === "paused" && <p className="pt-2 text-xs text-fg-3">{d.slaUi.pausedHint}</p>}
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
  const { d } = useI18n();
  return (
    <div className="flex items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-sm">
      <ArrowRight className="size-4" />
      {d.ticket.createdNotice} <TicketNo className="text-fg">{ticketNo}</TicketNo>. {d.ticket.createdNoticeEnd}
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
