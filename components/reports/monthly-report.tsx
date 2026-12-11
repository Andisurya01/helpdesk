"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Download, FileText, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, NativeSelect } from "@/components/ui/input";
import { EmptyState, MetricCard, PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/ticket-bits";
import { Time, useI18n } from "@/components/app/i18n";
import { PUBLIC_API_URL } from "@/lib/api";
import { formatDay } from "@/lib/contracts";
import { formatDuration } from "@/lib/dashboard";
import { formatMonth, formatNumber, formatRupiah, type MonthlyReport } from "@/lib/reports";
import { PRIORITIES, PRIORITY_LABEL, statusDisplay, TICKET_STATUSES } from "@/lib/ticket-status";

const TYPES = ["bug", "revision", "feature", "question"];

/**
 * Laporan bulanan per PT, sama untuk internal dan Admin Klien (isi dibatasi API).
 * PDF = cetak halaman ini (window.print); saat mencetak, menu dan filter disembunyikan
 * dan tema dipaksa terang supaya tidak menghabiskan tinta.
 */
export function MonthlyReportView({ r }: { r: MonthlyReport }) {
  const { d, locale } = useI18n();
  const x = d.report;
  const audience = r.internal ? "internal" : "client";

  React.useEffect(() => {
    const html = document.documentElement;
    let prev: string | null = null;
    const before = () => {
      prev = html.getAttribute("data-theme");
      html.setAttribute("data-theme", "light");
    };
    const after = () => {
      if (prev) html.setAttribute("data-theme", prev);
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);

  const q = new URLSearchParams({ month: r.month });
  if (r.org) q.set("org", r.org.id);
  if (r.clientProductId) q.set("product", r.clientProductId);
  const csvHref = `${PUBLIC_API_URL}/reports/monthly/csv?${q}`;
  const monthLabel = formatMonth(r.month, locale);
  const product = r.products.find((p) => p.id === r.clientProductId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={x.title}
        description={<span className="print:hidden">{r.internal ? x.descInternal : x.descClient}</span>}
        actions={
          r.org && (
            <div className="flex gap-2 print:hidden">
              <Button asChild>
                <a href={csvHref} download>
                  <Download />
                  {x.csv}
                </a>
              </Button>
              <Button variant="primary" onClick={() => window.print()}>
                <Printer />
                {x.print}
              </Button>
            </div>
          )
        }
      />
      <ReportFilters r={r} />

      {!r.org ? (
        <EmptyState
          icon={<FileText />}
          title={r.orgOptions.length ? x.pickOrg : x.noOrgs}
          description={r.orgOptions.length ? x.pickOrgHint : undefined}
        />
      ) : (
        <>
          <div className="flex flex-col gap-0.5 border-b border-line pb-3">
            <h2 className="text-lg font-medium">{x.heading(monthLabel)}</h2>
            <p className="text-sm text-fg-2">
              {r.org.code} · {r.org.name} · {product ? product.name : x.allProducts}
            </p>
            <p className="text-xs text-fg-3">
              {x.generated} <Time iso={r.generatedAt} />
            </p>
          </div>

          <section className="flex flex-col gap-3 break-inside-avoid">
            <h3 className="text-sm font-medium">{x.summary}</h3>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 print:grid-cols-4">
              <MetricCard label={x.created} value={r.summary.created} mono />
              <MetricCard label={x.resolved} value={r.summary.resolved} mono />
              <MetricCard label={x.openAtEnd} value={r.summary.openAtEnd} mono />
              <MetricCard label={x.rating} value={x.ratingValue(r.summary.ratingUp, r.summary.ratingDown)} />
              <MetricCard label={x.avgFirstResponse} value={formatDuration(r.summary.avgFirstResponseMin, locale, d)} mono />
              <MetricCard label={x.avgResolution} value={formatDuration(r.summary.avgResolutionMin, locale, d)} mono />
              <MetricCard label={x.slaFirst} value={pct(r.summary.slaFirstResponsePct, locale)} hint={r.summary.slaMeasured ? undefined : x.slaNone} mono />
              <MetricCard label={x.slaResolution} value={pct(r.summary.slaResolutionPct, locale)} hint={r.summary.slaMeasured ? undefined : x.slaNone} mono />
              {r.timeMinutes !== undefined && (
                <MetricCard label={x.timeLogged} value={x.hours(formatNumber(r.timeMinutes / 60, locale))} hint={x.internalOnly} mono />
              )}
            </div>
          </section>

          <Card className="break-inside-avoid">
            <CardHeader>
              <CardTitle>{x.breakdown}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6 sm:grid-cols-3 print:grid-cols-3">
              <Breakdown
                title={x.byType}
                rows={TYPES.map((k) => [d.ticket.type[k] ?? k, r.byType[k] ?? 0])}
                empty={x.none}
              />
              <Breakdown
                title={x.byPriority}
                rows={PRIORITIES.map((k) => [PRIORITY_LABEL[k][locale], r.byPriority[k] ?? 0])}
                empty={x.none}
              />
              <Breakdown title={x.byStatus} rows={statusRows(r, audience, locale)} empty={x.none} />
            </CardContent>
          </Card>

          <div className="grid items-start gap-6 lg:grid-cols-2 print:grid-cols-2">
            <Card className="break-inside-avoid">
              <CardHeader>
                <CardTitle>{x.contracts}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 text-sm">
                {r.contracts.length === 0 ? (
                  <p className="text-fg-2">{x.noContract}</p>
                ) : (
                  r.contracts.map((c) => (
                    <div key={c.clientProductId} className="flex flex-col gap-1">
                      <p className="font-medium">
                        {c.productName} · {d.contract.kinds[c.kind] ?? c.kind} · {d.contract.modes[c.revisionMode] ?? c.revisionMode}
                      </p>
                      <p className="text-xs text-fg-3">{x.until(formatDay(c.endsOn, locale))}</p>
                      {c.revisionMode === "quota" && c.quotaAmount !== null && (
                        <p>
                          <span className="text-fg-2">{x.quotaUsed}: </span>
                          {x.quotaValue(
                            formatNumber(c.quotaUsed ?? 0, locale, 2),
                            formatNumber(c.quotaAmount, locale, 2),
                            d.contract.units[c.quotaUnit ?? ""] ?? "",
                            d.contract.periods[c.quotaPeriod ?? ""] ?? "",
                          )}
                        </p>
                      )}
                      <p>
                        <span className="text-fg-2">{x.approved}: </span>
                        {x.approvedValue(c.approvedCount, c.approvedAmount > 0 ? formatRupiah(c.approvedAmount, locale) : "")}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="break-inside-avoid">
              <CardHeader>
                <CardTitle>{x.releases}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm">
                {r.releases.length === 0 ? (
                  <p className="text-fg-2">{x.noReleases}</p>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {r.releases.map((rl) => (
                      <li key={`${rl.productName}-${rl.version}`} className="flex justify-between gap-3">
                        <span>
                          {rl.productName} <span className="font-mono">{rl.version}</span>
                        </span>
                        <span className="text-fg-2">
                          <Time iso={rl.deployedAt} format="short" />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{x.tickets}</CardTitle>
              <p className="text-xs text-fg-3">{x.ticketsHint}</p>
            </CardHeader>
            <CardContent className="overflow-x-auto print:overflow-visible">
              {r.tickets.length === 0 ? (
                <p className="text-sm text-fg-2">{x.noTickets}</p>
              ) : (
                <table className="w-full text-xs">
                  <thead className="text-left text-fg-2">
                    <tr className="border-b border-line">
                      <th className="py-2 pr-3 font-normal">{x.col.no}</th>
                      <th className="py-2 pr-3 font-normal">{x.col.title}</th>
                      {!r.clientProductId && r.products.length > 1 && <th className="py-2 pr-3 font-normal">{x.col.product}</th>}
                      <th className="py-2 pr-3 font-normal">{x.col.type}</th>
                      <th className="py-2 pr-3 font-normal">{x.col.priority}</th>
                      <th className="py-2 pr-3 font-normal">{x.col.status}</th>
                      <th className="py-2 pr-3 font-normal">{x.col.created}</th>
                      <th className="py-2 pr-3 font-normal">{x.col.resolved}</th>
                      <th className="py-2 pr-3 font-normal">{x.col.sla}</th>
                      {r.internal && <th className="py-2 pr-3 font-normal">{x.col.assignee}</th>}
                      {r.internal && <th className="py-2 text-right font-normal">{x.col.time}</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {r.tickets.map((t) => (
                      <tr key={t.ticketNo} className="break-inside-avoid border-b border-line last:border-0 align-top">
                        <td className="whitespace-nowrap py-1.5 pr-3 font-mono">{t.ticketNo}</td>
                        <td className="min-w-48 py-1.5 pr-3">{t.title}</td>
                        {!r.clientProductId && r.products.length > 1 && <td className="py-1.5 pr-3">{t.productName}</td>}
                        <td className="whitespace-nowrap py-1.5 pr-3">{d.ticket.type[t.type] ?? t.type}</td>
                        <td className="whitespace-nowrap py-1.5 pr-3">{PRIORITY_LABEL[t.priority as keyof typeof PRIORITY_LABEL]?.[locale] ?? t.priority}</td>
                        <td className="whitespace-nowrap py-1.5 pr-3">
                          <StatusBadge status={t.status} audience={audience} />
                        </td>
                        <td className="whitespace-nowrap py-1.5 pr-3">
                          <Time iso={t.createdAt} format="short" />
                        </td>
                        <td className="whitespace-nowrap py-1.5 pr-3">{t.resolvedAt ? <Time iso={t.resolvedAt} format="short" /> : "—"}</td>
                        <td className="whitespace-nowrap py-1.5 pr-3">
                          {t.sla === null ? "—" : { met: x.slaMet, breached: x.slaBreached, running: x.slaRunning }[t.sla]}
                        </td>
                        {r.internal && <td className="whitespace-nowrap py-1.5 pr-3">{t.assignee ?? "—"}</td>}
                        {r.internal && (
                          <td className="whitespace-nowrap py-1.5 text-right font-mono">
                            {t.timeMinutes ? formatNumber(t.timeMinutes / 60, locale, 2) : "—"}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {r.truncated && <p className="mt-3 text-xs text-fg-3">{x.truncated(r.tickets.length)}</p>}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function pct(v: number | null, locale: "id" | "en") {
  return v === null ? "—" : `${formatNumber(v, locale, 0)}%`;
}

/** Klien melihat label status yang lebih sederhana; beberapa status digabung di bawah satu label. */
function statusRows(r: MonthlyReport, audience: "internal" | "client", locale: "id" | "en"): [string, number][] {
  const rows = new Map<string, number>();
  for (const s of TICKET_STATUSES) {
    const n = r.byStatus[s] ?? 0;
    if (!n) continue;
    const label = statusDisplay(s, audience, locale).label;
    rows.set(label, (rows.get(label) ?? 0) + n);
  }
  return [...rows];
}

function Breakdown({ title, rows, empty }: { title: string; rows: [string, number][]; empty: string }) {
  const shown = rows.filter(([, n]) => n > 0);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-fg-2">{title}</p>
      {shown.length === 0 ? (
        <p className="text-sm text-fg-3">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-1 text-sm">
          {shown.map(([label, n]) => (
            <li key={label} className="flex justify-between gap-3 border-b border-line pb-1 last:border-0">
              <span>{label}</span>
              <span className="font-mono">{n}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Bulan, PT (internal), dan produk; disimpan di URL supaya bisa dibagikan dan di-refresh. */
function ReportFilters({ r }: { r: MonthlyReport }) {
  const { d } = useI18n();
  const x = d.report;
  const router = useRouter();
  const pathname = usePathname();
  function go(next: { month?: string; org?: string; product?: string }) {
    const p = new URLSearchParams();
    const month = next.month ?? r.month;
    const org = next.org ?? r.org?.id ?? "";
    // Ganti PT → pilihan produk lama tidak berlaku lagi.
    const product = next.org !== undefined ? "" : (next.product ?? r.clientProductId);
    if (month) p.set("month", month);
    if (r.internal && org) p.set("org", org);
    if (product) p.set("product", product);
    router.push(`${pathname}?${p}`);
  }
  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <Input
        type="month"
        aria-label={x.month}
        className="w-auto"
        value={r.month}
        onChange={(e) => e.target.value && go({ month: e.target.value })}
      />
      {r.internal && (
        <NativeSelect aria-label={x.org} className="w-auto min-w-48" value={r.org?.id ?? ""} onChange={(e) => go({ org: e.target.value })}>
          <option value="">{x.chooseOrg}</option>
          {r.orgOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.code} · {o.name}
            </option>
          ))}
        </NativeSelect>
      )}
      {r.org && r.products.length > 1 && (
        <NativeSelect aria-label={x.product} className="w-auto min-w-40" value={r.clientProductId} onChange={(e) => go({ product: e.target.value })}>
          <option value="">{x.allProducts}</option>
          {r.products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </NativeSelect>
      )}
    </div>
  );
}
