"use client";

import { Check, Circle, CircleDot, Contrast as CircleHalf, TriangleAlert, X } from "lucide-react";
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
