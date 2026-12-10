import { Suspense } from "react";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { Skeleton } from "@/components/ui/feedback";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, MetricCard, PageBody, PageHeader } from "@/components/app/page-header";
import { DashboardFilters } from "@/components/dashboard/dashboard-filters";
import { WeeklyChart } from "@/components/dashboard/weekly-chart";
import { StatusBadge } from "@/components/app/ticket-bits";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { formatDuration, type InternalDashboard } from "@/lib/dashboard";
import { getI18n } from "@/lib/i18n/server";
import type { TicketStatus } from "@/lib/ticket-status";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Dashboard", "Dashboard");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Urutan kolom beban kerja: dari yang baru masuk sampai siap dicek.
const WORK_STATUSES: TicketStatus[] = ["new", "triage", "need_info", "estimating", "awaiting_approval", "in_progress", "in_review", "ready_for_uat"];

export default function DashboardPage({ searchParams }: Props) {
  return (
    <PageBody>
      <Suspense fallback={<PageHeader title="Dashboard" />}>
        <Header />
      </Suspense>
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}

async function Header() {
  const [me, { d }] = await Promise.all([getCurrentUser(), getI18n()]);
  const all = me.user.internalRole === "super_admin";
  return (
    <PageHeader
      title="Dashboard"
      description={all ? d.internal.dashAll : d.internal.dashMine}
    />
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-8 w-72" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

async function Dashboard({ searchParams }: Props) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const q = new URLSearchParams();
  if (one(sp.period)) q.set("period", one(sp.period));
  if (one(sp.org)) q.set("org", one(sp.org));
  // d = data dashboard; t = kamus (x = bagian internal).
  const [d, { d: t, locale }] = await Promise.all([apiGet<InternalDashboard>(`/dashboard/internal${q.size ? `?${q}` : ""}`), getI18n()]);
  const x = t.internal;
  const org = d.orgOptions.some((o) => o.id === one(sp.org)) ? one(sp.org) : "";
  const inPeriod = x.inPeriod[d.period];

  return (
    <div className="flex flex-col gap-6">
      <DashboardFilters period={d.period} org={org} orgs={d.orgOptions} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label={x.created} value={d.created} hint={inPeriod} mono />
        <MetricCard label={x.resolved} value={d.resolved} hint={inPeriod} mono />
        <MetricCard label={x.avgFirstResponse} value={formatDuration(d.avgFirstResponseMin, locale, t)} hint={x.avgFirstResponseHint} mono />
        <MetricCard label={x.avgResolution} value={formatDuration(d.avgResolutionMin, locale, t)} hint={x.avgResolutionHint} mono />
        <Link href="/internal?assigned=none" className="rounded-lg focus-visible:shadow-ring">
          <MetricCard label={x.unassigned} value={d.unassigned} hint={x.now} mono />
        </Link>
        <Link href="/internal?priority=urgent" className="rounded-lg focus-visible:shadow-ring">
          <MetricCard label={x.urgentOpen} value={d.urgent} hint={x.now} mono />
        </Link>
        <Link href="/internal?view=waiting" className="rounded-lg focus-visible:shadow-ring">
          <MetricCard label={x.waitingClient} value={d.waitingOnClient} hint={x.now} mono />
        </Link>
        <MetricCard label={x.open} value={d.open} hint={x.now} mono />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{x.weeklyTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <WeeklyChart weeks={d.weeks} />
        </CardContent>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader>
            <CardTitle>{x.perOrg}</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {d.orgs.length === 0 ? (
              <p className="text-sm text-fg-2">{x.noOrgs}</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-fg-2">
                  <tr className="border-b border-line">
                    <th className="py-2 align-bottom font-normal">{x.org}</th>
                    <th className="py-2 pl-3 text-right align-bottom font-normal">{x.active}</th>
                    <th className="py-2 pl-3 text-right align-bottom font-normal">{x.waitingClient}</th>
                    <th className="py-2 pl-3 text-right align-bottom font-normal">{x.urgent}</th>
                    <th className="py-2 pl-3 text-right align-bottom font-normal">{x.unassigned}</th>
                  </tr>
                </thead>
                <tbody>
                  {d.orgs.map((o) => (
                    <tr key={o.id} className="border-b border-line last:border-0">
                      <td className="py-2">
                        <span className="font-mono text-xs text-fg-2">{o.code}</span> {o.name}
                      </td>
                      <Num n={o.active} />
                      <Num n={o.waitingOnClient} />
                      <Num n={o.urgent} />
                      <Num n={o.unassigned} />
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{x.topProducts}</CardTitle>
          </CardHeader>
          <CardContent>
            {d.topProducts.length === 0 ? (
              <p className="text-sm text-fg-2">{x.noTicketsIn(inPeriod)}</p>
            ) : (
              <ol className="flex flex-col gap-2.5">
                {d.topProducts.map((p) => (
                  <li key={p.clientProductId} className="flex flex-col gap-1">
                    <div className="flex items-baseline gap-2 text-sm">
                      <span className="font-mono text-xs text-fg-2">{p.orgCode}</span>
                      <span className="min-w-0 flex-1 truncate">{p.name}</span>
                      <span className="font-mono tabular">{p.count}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-subtle">
                      <div className="h-full rounded-full bg-series-1" style={{ width: `${(p.count / d.topProducts[0].count) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{x.workload}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {d.workload.length === 0 ? (
            <EmptyState icon={<BarChart3 />} title={x.noWorkload} description={x.noWorkloadHint} />
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-fg-2">
                <tr className="border-b border-line">
                  <th className="py-2 align-bottom font-normal">{x.developer}</th>
                  <th className="py-2 align-bottom font-normal">{x.byStatus}</th>
                  <th className="py-2 pl-3 text-right align-bottom font-normal">{x.total}</th>
                </tr>
              </thead>
              <tbody>
                {d.workload.map((w) => (
                  <tr key={w.userId} className="border-b border-line align-top last:border-0">
                    <td className="py-2 pr-4">{w.name}</td>
                    <td className="py-2">
                      <div className="flex flex-wrap gap-1.5">
                        {WORK_STATUSES.filter((s) => w.byStatus[s]).map((s) => (
                          <span key={s} className="inline-flex items-center gap-1">
                            <StatusBadge status={s} audience="internal" />
                            <span className="font-mono text-xs tabular">{w.byStatus[s]}</span>
                          </span>
                        ))}
                      </div>
                    </td>
                    <Num n={w.total} />
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.dash.slaTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard label={t.dash.slaFirst} value={pct(d.slaFirstResponsePct)} hint={inPeriod} mono />
            <MetricCard label={t.dash.slaResolution} value={pct(d.slaResolutionPct)} hint={inPeriod} mono />
            <MetricCard label={t.dash.slaBreachedOpen} value={d.slaBreachedOpen} hint={x.now} mono />
            <MetricCard label={t.dash.outOfContract} value={d.outOfContractOpen} hint={x.now} mono />
          </div>
          {d.slaMeasured === 0 && <p className="text-xs text-fg-3">{t.dash.slaEmpty}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.dash.ratingTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard
              label={t.dash.ratingTitle}
              value={pct(d.ratingUp + d.ratingDown > 0 ? (d.ratingUp * 100) / (d.ratingUp + d.ratingDown) : null)}
              hint={inPeriod}
              mono
            />
            <MetricCard label={`👍 ${t.dash.ratingUp}`} value={d.ratingUp} hint={inPeriod} mono />
            <MetricCard label={`👎 ${t.dash.ratingDown}`} value={d.ratingDown} hint={inPeriod} mono />
          </div>
          {d.ratingUp + d.ratingDown === 0 && <p className="text-xs text-fg-3">{t.dash.ratingEmpty}</p>}
        </CardContent>
      </Card>
    </div>
  );
}

function pct(n: number | null) {
  return n === null ? "—" : `${Math.round(n)}%`;
}

function Num({ n }: { n: number }) {
  return <td className={`py-2 pl-3 text-right font-mono tabular ${n === 0 ? "text-fg-3" : ""}`}>{n}</td>;
}

