import type { TicketStatus } from "@/lib/ticket-status";

export type Period = "7d" | "30d" | "month";

export const PERIOD_LABEL: Record<Period, string> = { "7d": "7 hari", "30d": "30 hari", month: "Bulan ini" };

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
  weeks: WeekPoint[];
  orgs: { id: string; code: string; name: string; active: number; waitingOnClient: number; urgent: number; unassigned: number }[];
  workload: { userId: string; name: string; total: number; byStatus: Partial<Record<TicketStatus, number>> }[];
  topProducts: { clientProductId: string; name: string; orgCode: string; count: number }[];
  orgOptions: { id: string; code: string; name: string }[];
};

export type ClientHome = {
  actions: { ticketNo: string; title: string; status: TicketStatus; since: string }[];
  products: { id: string; name: string; version: string | null; active: number; waiting: number; outage: boolean }[];
};

/** Durasi dalam menit → "45 mnt", "3,5 jam", "2,1 hari". */
export function formatDuration(min: number | null) {
  if (min === null) return "—";
  if (min < 60) return `${Math.max(1, Math.round(min))} mnt`;
  const fmt = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  if (min < 60 * 24) return `${fmt(min / 60)} jam`;
  return `${fmt(min / 60 / 24)} hari`;
}

const weekFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
/** "2026-12-07" → "7 Des" (tanggal kalender, tanpa geser zona waktu). */
export function formatWeek(start: string) {
  return weekFmt.format(new Date(`${start}T00:00:00Z`));
}
