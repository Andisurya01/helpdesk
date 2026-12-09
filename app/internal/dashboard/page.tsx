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
import { formatDuration, PERIOD_LABEL, type InternalDashboard } from "@/lib/dashboard";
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
  const me = await getCurrentUser();
  const all = me.user.internalRole === "super_admin";
  return (
    <PageHeader
      title="Dashboard"
      description={all ? "Ringkasan semua PT dan produk." : "Ringkasan PT dan produk yang Anda tangani, serta beban kerja Anda."}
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
  const d = await apiGet<InternalDashboard>(`/dashboard/internal${q.size ? `?${q}` : ""}`);
  const org = d.orgOptions.some((o) => o.id === one(sp.org)) ? one(sp.org) : "";
  const inPeriod = PERIOD_LABEL[d.period].toLowerCase();

  return (
    <div className="flex flex-col gap-6">
      <DashboardFilters period={d.period} org={org} orgs={d.orgOptions} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Tiket masuk" value={d.created} hint={inPeriod} mono />
        <MetricCard label="Selesai" value={d.resolved} hint={inPeriod} mono />
        <MetricCard label="Rata-rata respons pertama" value={formatDuration(d.avgFirstResponseMin)} hint="balasan publik pertama tim" mono />
        <MetricCard label="Rata-rata penyelesaian" value={formatDuration(d.avgResolutionMin)} hint="dari masuk sampai selesai" mono />
        <Link href="/internal?assigned=none" className="rounded-lg focus-visible:shadow-ring">
          <MetricCard label="Belum di-assign" value={d.unassigned} hint="saat ini" mono />
        </Link>
        <Link href="/internal?priority=urgent" className="rounded-lg focus-visible:shadow-ring">
          <MetricCard label="Darurat aktif" value={d.urgent} hint="saat ini" mono />
        </Link>
        <Link href="/internal?view=waiting" className="rounded-lg focus-visible:shadow-ring">
          <MetricCard label="Menunggu klien" value={d.waitingOnClient} hint="saat ini" mono />
        </Link>
        <MetricCard label="Tiket aktif" value={d.open} hint="saat ini" mono />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tiket masuk vs selesai per minggu</CardTitle>
        </CardHeader>
        <CardContent>
          <WeeklyChart weeks={d.weeks} />
        </CardContent>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Per PT</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {d.orgs.length === 0 ? (
              <p className="text-sm text-fg-2">Belum ada PT yang bisa Anda lihat.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-fg-2">
                  <tr className="border-b border-line">
                    <th className="py-2 font-normal">PT</th>
                    <th className="py-2 text-right font-normal">Aktif</th>
                    <th className="py-2 text-right font-normal">Menunggu klien</th>
                    <th className="py-2 text-right font-normal">Darurat</th>
                    <th className="py-2 text-right font-normal">Belum di-assign</th>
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
            <CardTitle>Produk dengan tiket terbanyak</CardTitle>
          </CardHeader>
          <CardContent>
            {d.topProducts.length === 0 ? (
              <p className="text-sm text-fg-2">Belum ada tiket masuk {inPeriod}.</p>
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
          <CardTitle>Beban kerja</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {d.workload.length === 0 ? (
            <EmptyState icon={<BarChart3 />} title="Belum ada tiket aktif yang di-assign" description="Tiket yang diserahkan ke developer muncul di sini per status." />
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-fg-2">
                <tr className="border-b border-line">
                  <th className="py-2 font-normal">Developer</th>
                  <th className="py-2 font-normal">Per status</th>
                  <th className="py-2 text-right font-normal">Total</th>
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

      <p className="text-xs text-fg-3">Kepatuhan SLA, rating, kuota, dan kontrak akan tampil setelah fitur kontrak dan SLA aktif.</p>
    </div>
  );
}

function Num({ n }: { n: number }) {
  return <td className={`py-2 text-right font-mono tabular ${n === 0 ? "text-fg-3" : ""}`}>{n}</td>;
}

