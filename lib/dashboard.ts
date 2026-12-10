import type { TicketStatus } from "@/lib/ticket-status";
import type { Dict, Locale } from "@/lib/i18n/dict";
import type { ContractInfo } from "@/lib/contracts";

export type Period = "7d" | "30d" | "month";

export const PERIODS: Period[] = ["7d", "30d", "month"];

export type WeekPoint = { start: string; created: number; resolved: number };

export type InternalDashboard = {
  period: Period;
  from: string;
  created: number;
  resolved: number;
  avgFirstResponseMin: number | null;
  avgResolutionMin: number | null;
  open: number;
  unassigned: number;
  urgent: number;
  waitingOnClient: number;
  slaFirstResponsePct: number | null;
  slaResolutionPct: number | null;
  slaMeasured: number;
  slaBreachedOpen: number;
  outOfContractOpen: number;
  ratingUp: number;
  ratingDown: number;
  weeks: WeekPoint[];
  orgs: { id: string; code: string; name: string; active: number; waitingOnClient: number; urgent: number; unassigned: number }[];
  workload: { userId: string; name: string; total: number; byStatus: Partial<Record<TicketStatus, number>> }[];
  topProducts: { clientProductId: string; name: string; orgCode: string; count: number }[];
  orgOptions: { id: string; code: string; name: string }[];
};

export type ClientHome = {
  actions: { ticketNo: string; title: string; status: TicketStatus; since: string }[];
  products: { id: string; name: string; version: string | null; active: number; waiting: number; outage: boolean; contract?: ContractInfo }[];
};

/** Durasi dalam menit → "45 mnt", "3,5 jam", "2,1 hari" (atau "45 min", "3.5 h", "2.1 d"). */
export function formatDuration(min: number | null, locale: Locale, d: Dict) {
  if (min === null) return "—";
  if (min < 60) return d.internal.minutes(String(Math.max(1, Math.round(min))));
  const fmt = (n: number) => n.toLocaleString(locale === "en" ? "en-GB" : "id-ID", { maximumFractionDigits: 1 });
  if (min < 60 * 24) return d.internal.hours(fmt(min / 60));
  return d.internal.days(fmt(min / 60 / 24));
}

/** "2026-12-07" → "7 Des" / "7 Dec" (tanggal kalender, tanpa geser zona waktu). */
export function formatWeek(start: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${start}T00:00:00Z`),
  );
}
