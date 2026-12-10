import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageBody } from "@/components/app/page-header";
import { MonthlyReportView } from "@/components/reports/monthly-report";
import { ReportSkeleton } from "@/components/reports/report-skeleton";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { reportQuery, type MonthlyReport } from "@/lib/reports";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Laporan", "Reports");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Laporan bulanan PT sendiri, hanya untuk Admin Klien (API juga menolak peran lain dengan 403).
export default function LaporanPortalPage({ searchParams }: Props) {
  return (
    <PageBody>
      <Suspense fallback={<ReportSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}

async function Content({ searchParams }: Props) {
  const me = await getCurrentUser();
  if (me.user.clientRole !== "admin") redirect("/");
  const q = reportQuery(await searchParams);
  q.delete("org");
  const r = await apiGet<MonthlyReport>(`/reports/monthly${q.size ? `?${q}` : ""}`);
  return <MonthlyReportView r={r} />;
}
