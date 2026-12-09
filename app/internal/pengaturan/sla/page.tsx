import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarOff, ChevronLeft, ChevronRight, Gauge } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState, PageBody, PageHeader, Section } from "@/components/app/page-header";
import { ListRow } from "@/components/app/list-row";
import { Tr } from "@/components/app/i18n";
import { CalendarForm, HolidayDialog, RemoveHolidayButton, SLAPolicyDialog } from "@/components/admin/sla-forms";
import { requireSuperAdmin } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import { PRIORITY_LABEL } from "@/lib/ticket-status";
import { formatHolidayDate, formatTarget, type SLASettings } from "@/lib/sla";

export const generateMetadata = pageTitle("SLA dan jam kerja", "SLA and working hours");

type SP = Promise<Record<string, string | string[] | undefined>>;

export default function SLAPage({ searchParams }: { searchParams: SP }) {
  return (
    <PageBody className="max-w-4xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/pengaturan">
          <ArrowLeft />
          <Tr k="internal.settings" />
        </Link>
      </Button>
      <PageHeader title={<Tr k="sla.title" />} description={<Tr k="sla.description" />} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}

async function Content({ searchParams }: { searchParams: SP }) {
  await requireSuperAdmin();
  const sp = await searchParams;
  const raw = Number(Array.isArray(sp.year) ? sp.year[0] : sp.year);
  const q = Number.isInteger(raw) && raw >= 2000 && raw <= 2100 ? `?year=${raw}` : "";
  const [data, { d, locale }] = await Promise.all([apiGet<SLASettings>(`/admin/sla${q}`), getI18n()]);
  const s = d.sla;
  const year = data.year;

  return (
    <div className="flex flex-col gap-8">
      <Section title={s.hoursTitle} description={s.hoursHint}>
        <CalendarForm key={data.calendar.id} calendar={data.calendar} timezones={data.timezones} />
      </Section>

      <Section
        title={s.holidaysTitle}
        description={s.holidaysHint}
        actions={
          <>
            <div className="flex items-center">
              <Button size="icon-sm" variant="ghost" asChild aria-label={s.prevYear}>
                <Link href={`?year=${year - 1}`} scroll={false}>
                  <ChevronLeft />
                </Link>
              </Button>
              <span className="w-12 text-center font-mono text-sm tabular">{year}</span>
              <Button size="icon-sm" variant="ghost" asChild aria-label={s.nextYear}>
                <Link href={`?year=${year + 1}`} scroll={false}>
                  <ChevronRight />
                </Link>
              </Button>
            </div>
            <HolidayDialog year={year} />
          </>
        }
      >
        {data.holidays.length === 0 ? (
          <EmptyState icon={<CalendarOff />} title={s.noHolidays(year)} description={s.noHolidaysHint} />
        ) : (
          <Card className="overflow-hidden">
            {data.holidays.map((h) => (
              <ListRow
                key={h.id}
                title={h.name}
                subtitle={formatHolidayDate(h.date, locale)}
                action={<RemoveHolidayButton holiday={h} />}
              />
            ))}
          </Card>
        )}
      </Section>

      <Section title={s.policiesTitle} description={s.policiesHint} actions={<SLAPolicyDialog />}>
        {data.policies.length === 0 ? (
          <EmptyState icon={<Gauge />} title={s.noPolicies} description={s.noPoliciesHint} />
        ) : (
          <div className="flex flex-col gap-3">
            {data.policies.map((p) => (
              <Card key={p.id} className="flex flex-col gap-3 p-4">
                <div className="flex items-center gap-3">
                  <span className="font-medium">{p.name}</span>
                  <span className="text-xs text-fg-3">{p.contractCount ? s.usedBy(p.contractCount) : s.unused}</span>
                  <div className="ml-auto">
                    <SLAPolicyDialog policy={p} />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-xs text-fg-2">
                      <tr className="border-b border-line">
                        <th className="py-2 font-normal">{d.ticket.priority}</th>
                        <th className="py-2 pl-3 text-right font-normal">{s.firstResponse}</th>
                        <th className="py-2 pl-3 text-right font-normal">{s.resolution}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {p.targets.map((t) => (
                        <tr key={t.priority} className="border-b border-line last:border-0">
                          <td className="py-2">
                            {PRIORITY_LABEL[t.priority][locale]}
                            {t.aroundTheClock && (
                              <Badge variant="outline" className="ml-2">
                                {s.aroundTheClock}
                              </Badge>
                            )}
                          </td>
                          <td className="py-2 pl-3 text-right font-mono tabular">{formatTarget(t.firstResponseMinutes, locale, d)}</td>
                          <td className="py-2 pl-3 text-right font-mono tabular">{formatTarget(t.resolutionMinutes, locale, d)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}
