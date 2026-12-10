import { Suspense } from "react";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { PriorityIndicator, StatusBadge } from "@/components/app/ticket-bits";
import { DashboardFilters } from "@/components/dashboard/dashboard-filters";
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import { ACTIVE_STATUSES, type Workload, type WorkloadEntry } from "@/lib/board";
import { PRIORITIES } from "@/lib/ticket-status";
import type { Dict } from "@/lib/i18n/dict";

export const generateMetadata = pageTitle("Beban kerja", "Workload");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function WorkloadPage({ searchParams }: Props) {
  return (
    <PageBody>
      <Suspense fallback={<PageHeader title="Dashboard" />}>
        <Header />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <WorkloadData searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}

async function Header() {
  const [me, { d }] = await Promise.all([getCurrentUser(), getI18n()]);
  const all = me.user.internalRole === "super_admin";
  return <PageHeader title="Dashboard" description={all ? d.workload.descriptionAll : d.workload.descriptionDev} />;
}

async function WorkloadData({ searchParams }: Props) {
  const sp = await searchParams;
  const want = (Array.isArray(sp.org) ? sp.org[0] : sp.org) ?? "";
  const [w, me, { d }] = await Promise.all([
    apiGet<Workload>(`/dashboard/workload${want ? `?org=${encodeURIComponent(want)}` : ""}`),
    getCurrentUser(),
    getI18n(),
  ]);
  const org = w.orgOptions.some((o) => o.id === want) ? want : "";
  const rows = w.unassigned.total > 0 ? [w.unassigned, ...w.rows] : w.rows;
  const max = Math.max(1, ...rows.map((r) => r.total));
  const kanban = (assignee: string) => `/internal/kanban?${new URLSearchParams(org ? { assignee, org } : { assignee })}`;

  return (
    <div className="flex flex-col gap-4">
      <DashboardTabs active="workload" org={org} />
      <DashboardFilters org={org} orgs={w.orgOptions} />
      {w.total === 0 && w.rows.length === 0 ? (
        <EmptyState icon={<BarChart3 />} title={d.workload.empty} description={d.workload.emptyHint} />
      ) : (
        <Card className="overflow-hidden">
          <ul>
            {rows.map((r) => (
              <Row
                key={r.userId || "none"}
                r={r}
                d={d}
                max={max}
                me={r.userId === me.user.id}
                href={kanban(r.userId || "none")}
              />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function Row({ r, d, max, me, href }: { r: WorkloadEntry; d: Dict; max: number; me: boolean; href: string }) {
  const name = r.userId ? r.name : d.workload.unassigned;
  return (
    <li className="flex flex-col gap-2 border-b border-line px-4 py-3 last:border-b-0 md:flex-row md:items-start md:gap-4">
      <div className="flex min-w-0 items-center gap-2.5 md:w-64 md:shrink-0">
        {r.userId ? <Avatar name={r.name} size="md" /> : <span className="size-6 shrink-0 rounded-full border border-dashed border-line-strong" />}
        <div className="flex min-w-0 flex-col">
          <Link href={href} className="truncate text-sm font-medium hover:underline" title={d.workload.openKanban(name)}>
            {name}
            {me && <span className="font-normal text-fg-3"> ({d.workload.me})</span>}
          </Link>
          <span className="text-xs text-fg-2">{r.total > 0 ? d.workload.total(r.total) : d.workload.idle}</span>
        </div>
      </div>
      {r.total > 0 && (
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="h-1.5 rounded-full bg-subtle" aria-hidden>
            <div className={r.userId ? "h-full rounded-full bg-series-1" : "h-full rounded-full bg-series-2"} style={{ width: `${(r.total / max) * 100}%` }} />
          </div>
          <dl className="flex flex-col gap-1.5 text-xs sm:flex-row sm:flex-wrap sm:gap-x-6">
            <div className="flex flex-wrap items-center gap-1.5">
              <dt className="sr-only">{d.workload.byStatus}</dt>
              {ACTIVE_STATUSES.filter((s) => r.byStatus[s]).map((s) => (
                <dd key={s} className="inline-flex items-center gap-1">
                  <StatusBadge status={s} audience="internal" />
                  <span className="font-mono tabular">{r.byStatus[s]}</span>
                </dd>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <dt className="sr-only">{d.workload.byPriority}</dt>
              {PRIORITIES.filter((p) => r.byPriority[p]).map((p) => (
                <dd key={p} className="inline-flex items-center gap-1">
                  <PriorityIndicator priority={p} showLabel />
                  <span className="font-mono tabular">{r.byPriority[p]}</span>
                </dd>
              ))}
            </div>
          </dl>
        </div>
      )}
    </li>
  );
}
