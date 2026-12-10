import { Suspense } from "react";
import { PageBody } from "@/components/app/page-header";
import { MonthlyReportView } from "@/components/reports/monthly-report";
import { ReportSkeleton } from "@/components/reports/report-skeleton";
import { apiGet } from "@/lib/server-api";
import { reportQuery, type MonthlyReport } from "@/lib/reports";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Laporan", "Reports");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Laporan bulanan per PT. Developer hanya melihat PT/produk yang ditugaskan (dibatasi API).
export default function LaporanPage({ searchParams }: Props) {
  return (
    <PageBody>
      <Suspense fallback={<ReportSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}

async function Content({ searchParams }: Props) {
  const q = reportQuery(await searchParams);
  const r = await apiGet<MonthlyReport>(`/reports/monthly${q.size ? `?${q}` : ""}`);
  return <MonthlyReportView r={r} />;
}
