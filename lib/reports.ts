import type { TicketStatus } from "@/lib/ticket-status";
import type { Locale } from "@/lib/i18n/dict";

// Laporan bulanan per PT (helpdesk-api GET /reports/monthly, CSV di /reports/monthly/csv).

export type ReportOrg = { id: string; code: string; name: string };

export type ReportContract = {
  clientProductId: string;
  productName: string;
  kind: string;
  startsOn: string;
  endsOn: string;
  revisionMode: "free" | "quota" | "paid";
  quotaUnit: string | null;
  quotaAmount: number | null;
  quotaPeriod: string | null;
  quotaUsed: number | null;
  approvedCount: number;
  approvedAmount: number;
};

export type ReportTicket = {
  ticketNo: string;
  title: string;
  productName: string;
  type: string;
  priority: string;
  status: TicketStatus;
  createdAt: string;
  firstResponseAt: string | null;
  resolvedAt: string | null;
  sla: "met" | "breached" | "running" | null;
  rating: "up" | "down" | null;
  version: string | null;
  /** Hanya internal. */
  assignee?: string | null;
  timeMinutes?: number | null;
};

export type MonthlyReport = {
  month: string;
  from: string;
  to: string;
  generatedAt: string;
  internal: boolean;
  org: ReportOrg | null;
  orgOptions: ReportOrg[];
  products: { id: string; name: string; version: string | null }[];
  clientProductId: string;
  summary: {
    created: number;
    resolved: number;
    openAtEnd: number;
    avgFirstResponseMin: number | null;
    avgResolutionMin: number | null;
    slaFirstResponsePct: number | null;
    slaResolutionPct: number | null;
    slaMeasured: number;
    ratingUp: number;
    ratingDown: number;
  };
  byType: Record<string, number>;
  byPriority: Record<string, number>;
  byStatus: Partial<Record<TicketStatus, number>>;
  contracts: ReportContract[];
  releases: { version: string; productName: string; deployedAt: string }[];
  timeMinutes?: number;
  tickets: ReportTicket[];
  truncated: boolean;
};

/** Parameter URL halaman laporan → query API (hanya yang diisi). */
export function reportQuery(sp: Record<string, string | string[] | undefined>) {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const q = new URLSearchParams();
  for (const k of ["month", "org", "product"]) if (one(sp[k])) q.set(k, one(sp[k]));
  return q;
}

/** "2026-11" → "November 2026" / "November 2026". */
export function formatMonth(month: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
}

export function formatNumber(n: number, locale: Locale, digits = 1) {
  return n.toLocaleString(locale === "en" ? "en-GB" : "id-ID", { maximumFractionDigits: digits });
}

export function formatRupiah(n: number, locale: Locale) {
  return n.toLocaleString(locale === "en" ? "en-GB" : "id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
}
