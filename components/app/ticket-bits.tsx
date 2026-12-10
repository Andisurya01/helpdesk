"use client";

import { Check, Circle, CircleDot, Clock, Contrast as CircleHalf, Pause, TriangleAlert, X } from "lucide-react";
import type { SlaStatus } from "@/lib/tickets";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/app/i18n";
import {
  PRIORITY_LABEL,
  statusDisplay,
  type Audience,
  type Locale,
  type Priority,
  type StatusIcon,
  type TicketStatus,
} from "@/lib/ticket-status";

const icons: Record<StatusIcon, React.ComponentType<{ className?: string }>> = {
  dot: CircleDot,
  half: CircleHalf,
  empty: Circle,
  check: Check,
  cross: X,
};

/** Badge status. Klien melihat label gabungan; tim internal melihat status apa adanya. */
export function StatusBadge({
  status,
  audience,
  locale,
  className,
}: {
  status: TicketStatus;
  audience: Audience;
  locale?: Locale;
  className?: string;
}) {
  const ctx = useI18n();
  const d = statusDisplay(status, audience, locale ?? ctx.locale);
  const Icon = icons[d.icon];
  return (
    <Badge variant={d.tone} className={className}>
      <Icon />
      {d.label}
    </Badge>
  );
}

const level: Record<Exclude<Priority, "urgent">, number> = { low: 1, medium: 2, high: 3 };

/** Prioritas: batang sinyal 1–3; Darurat menjadi badge solid dengan ikon peringatan. */
export function PriorityIndicator({
  priority,
  locale,
  showLabel = false,
  className,
}: {
  priority: Priority;
  locale?: Locale;
  showLabel?: boolean;
  className?: string;
}) {
  const ctx = useI18n();
  const label = PRIORITY_LABEL[priority][locale ?? ctx.locale];
  if (priority === "urgent") {
    return (
      <Badge variant="solid" className={className}>
        <TriangleAlert />
        {label}
      </Badge>
    );
  }
  const n = level[priority];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs text-fg-2", className)} title={label}>
      <span className="inline-flex h-3 items-end gap-0.5" aria-hidden>
        {[5, 8, 12].map((h, i) => (
          <i key={h} className={cn("w-0.75 rounded-[1px]", i < n ? "bg-fg" : "bg-line-strong")} style={{ height: h }} />
        ))}
      </span>
      {showLabel ? label : <span className="sr-only">{label}</span>}
    </span>
  );
}

/** Nomor tiket (PTA-0012) dengan huruf mono. */
export function TicketNo({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("font-mono text-xs tabular text-fg-2", className)}>{children}</span>;
}

/** Lencana SLA (internal): sisa waktu target yang sedang berjalan. */
export function SlaBadge({ sla, compact, className }: { sla: SlaStatus; compact?: boolean; className?: string }) {
  const { d, fmt } = useI18n();
  const label = d.slaUi.states[sla.state];
  const title =
    sla.dueAt && sla.target && (sla.state === "ok" || sla.state === "warning" || sla.state === "breached")
      ? d.slaUi.due(d.slaUi.targets[sla.target], fmt.dateTime(sla.dueAt))
      : label;
  const Icon = sla.state === "paused" ? Pause : sla.state === "met" ? Check : sla.state === "ok" ? Clock : TriangleAlert;
  if (compact && sla.state === "ok") {
    return (
      <span className={cn("inline-flex items-center text-fg-3", className)} title={title}>
        <Clock className="size-3.5" />
        <span className="sr-only">{title}</span>
      </span>
    );
  }
  return (
    <Badge variant={sla.state === "breached" || sla.state === "missed" ? "solid" : sla.state === "warning" ? "outline" : "subtle"} className={className} title={title}>
      <Icon />
      {label}
    </Badge>
  );
}
