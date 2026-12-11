import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { PriorityIndicator } from "@/components/app/ticket-bits";
import { Tr } from "@/components/app/i18n";
import { apiGet } from "@/lib/server-api";
import { getCurrentUser } from "@/lib/session";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import { TIMEZONES } from "@/lib/i18n/format";
import type { Dict, Locale } from "@/lib/i18n/dict";
import { formatTarget } from "@/lib/sla";
import {
  formatDay,
  formatRupiah,
  groupHours,
  quotaLevel,
  quotaLine,
  type OrgContractsView,
  type PortalContract,
} from "@/lib/contracts";

export const generateMetadata = pageTitle("Kontrak", "Contracts");

// Kontrak per produk PT sendiri, hanya untuk Admin Klien (API juga menolak peran lain dengan 403).
export default function KontrakPortalPage() {
  return (
    <PageBody className="max-w-5xl">
      <PageHeader title={<Tr k="contractPage.title" />} description={<Tr k="contractPage.description" />} />
      <Suspense fallback={<Skeleton className="h-72" />}>
        <Content />
      </Suspense>
    </PageBody>
  );
}

async function Content() {
  const me = await getCurrentUser();
  if (me.user.clientRole !== "admin") redirect("/");
  const [v, { d, locale }] = await Promise.all([apiGet<OrgContractsView>("/org/contracts"), getI18n()]);
  const x = d.contractPage;
  if (v.products.length === 0) {
    return <EmptyState icon={<Package />} title={x.noProducts} description={x.noProductsHint} />;
  }
  const hasTargets = v.products.some((p) => p.contracts.some((c) => c.targets.length > 0));
  return (
    <div className="flex flex-col gap-4">
      {v.products.map((p) => (
        <ProductCard key={p.id} name={p.name} contracts={p.contracts} d={d} locale={locale} />
      ))}
      {hasTargets && v.workHours && <WorkHours w={v.workHours} d={d} locale={locale} />}
    </div>
  );
}

type Ctx = { d: Dict; locale: Locale };

function ProductCard({ name, contracts, d, locale }: { name: string; contracts: PortalContract[] } & Ctx) {
  const x = d.contractPage;
  const active = contracts.find((c) => c.state === "active");
  const upcoming = contracts.filter((c) => c.state === "upcoming").reverse(); // terdekat dulu
  const ended = contracts.filter((c) => c.state === "ended");
  return (
    <Card>
      <CardHeader className="flex-wrap">
        <CardTitle className="min-w-0 break-words">{name}</CardTitle>
        {active && <Badge>{d.contract.kinds[active.kind]}</Badge>}
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {active ? (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-5">
              <Block title={x.period}>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  {x.range(formatDay(active.startsOn, locale), formatDay(active.endsOn, locale))}
                  {active.daysLeft !== null && (
                    <Badge variant={active.daysLeft <= 30 ? "solid" : "outline"}>{x.daysLeft(active.daysLeft)}</Badge>
                  )}
                </p>
              </Block>
              <Block title={x.revisions}>
                <Revisions c={active} d={d} locale={locale} />
              </Block>
            </div>
            <Block title={x.targets}>
              <Targets c={active} d={d} locale={locale} />
            </Block>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium">{x.noActive}</p>
            <p className="text-sm text-fg-2">{x.noActiveHint}</p>
          </div>
        )}
        {upcoming.length > 0 && (
          <div className="border-t border-line pt-4">
            <Block title={x.upcoming}>
              <ContractRows items={upcoming} d={d} locale={locale} />
            </Block>
          </div>
        )}
        {ended.length > 0 && (
          <details className="border-t border-line pt-4">
            <summary className="cursor-pointer text-xs text-fg-2">{x.history(ended.length)}</summary>
            <div className="mt-3">
              <ContractRows items={ended} d={d} locale={locale} />
            </div>
          </details>
        )}
      </CardContent>
    </Card>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <h4 className="text-xs font-medium text-fg-3">{title}</h4>
      {children}
    </section>
  );
}

function Revisions({ c, d, locale }: { c: PortalContract } & Ctx) {
  const x = d.contractPage;
  const level = quotaLevel(c);
  const line = quotaLine(c, d);
  const used = c.quotaUsed ?? 0;
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p className="font-medium">
        {x.modes[c.revisionMode]}
        {c.revisionMode === "paid" && c.rateAmount !== null && (
          <span className="font-normal text-fg-2">
            {" · "}
            {d.contract.rateLine(formatRupiah(c.rateAmount, locale), d.contract.units[c.rateUnit ?? "hour"])}
          </span>
        )}
      </p>
      {line && c.quotaAmount && (
        <>
          <div
            role="meter"
            aria-label={x.meterAria}
            aria-valuemin={0}
            aria-valuemax={c.quotaAmount}
            aria-valuenow={Math.min(used, c.quotaAmount)}
            aria-valuetext={line}
            className="h-2 overflow-hidden rounded-full bg-line"
          >
            <div className="h-full rounded-full bg-fg" style={{ width: `${Math.min(100, (used / c.quotaAmount) * 100)}%` }} />
          </div>
          <p className="flex flex-wrap items-center gap-2">
            {line}
            {level === "low" && <Badge variant="outline">{d.quota.low}</Badge>}
            {level === "out" && <Badge variant="solid">{d.quota.out}</Badge>}
          </p>
        </>
      )}
      <p className="text-xs text-fg-3">{x.modeHints[c.revisionMode]}</p>
    </div>
  );
}

function Targets({ c, d, locale }: { c: PortalContract } & Ctx) {
  const x = d.contractPage;
  if (c.targets.length === 0) return <p className="text-sm text-fg-2">{x.noTargets}</p>;
  return (
    <div className="flex flex-col gap-2">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-fg-3">
            <th className="py-1.5 pr-3 font-normal">{x.priority}</th>
            <th className="py-1.5 pr-3 font-normal">{x.first}</th>
            <th className="py-1.5 font-normal">{x.resolution}</th>
          </tr>
        </thead>
        <tbody>
          {c.targets.map((t) => (
            <tr key={t.priority} className="border-b border-line align-top last:border-0">
              <td className="py-2 pr-3">
                <PriorityIndicator priority={t.priority} showLabel />
                {t.aroundTheClock && <span className="mt-1 block text-xs text-fg-3">{x.allDay}</span>}
              </td>
              <td className="tabular py-2 pr-3">{formatTarget(t.firstResponseMinutes, locale, d)}</td>
              <td className="tabular py-2">{formatTarget(t.resolutionMinutes, locale, d)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-fg-3">{x.targetsHint}</p>
    </div>
  );
}

function ContractRows({ items, d, locale }: { items: PortalContract[] } & Ctx) {
  const x = d.contractPage;
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {items.map((c) => (
        <li key={c.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="font-medium">{d.contract.kinds[c.kind]}</span>
          <span>{x.range(formatDay(c.startsOn, locale), formatDay(c.endsOn, locale))}</span>
          <span className="text-fg-2">
            {x.revisions}: {x.modes[c.revisionMode]}
          </span>
        </li>
      ))}
    </ul>
  );
}

function WorkHours({ w, d, locale }: { w: NonNullable<OrgContractsView["workHours"]> } & Ctx) {
  const x = d.contractPage;
  const tz = TIMEZONES.find((t) => t.value === w.timezone);
  const day = (n: number) => d.sla.weekdays[n - 1];
  return (
    <Card>
      <CardHeader>
        <CardTitle>{x.hours}</CardTitle>
        <span className="text-xs text-fg-3">{tz ? tz[locale] : w.timezone}</span>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <dl className="grid w-fit grid-cols-[auto_auto] gap-x-6 gap-y-1 text-sm">
          {groupHours(w.hours).map((g) => (
            <div key={g.from} className="contents">
              <dt className="text-fg-2">{g.from === g.to ? day(g.from) : x.dayRange(day(g.from), day(g.to))}</dt>
              <dd className="tabular">{g.time}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-fg-3">{x.hoursHint}</p>
      </CardContent>
    </Card>
  );
}
