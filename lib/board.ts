import type { TicketSummary } from "@/lib/tickets";
import type { Priority, TicketStatus } from "@/lib/ticket-status";

/** GET /board: kartu Kanban (tiket aktif + Selesai 7 hari terakhir) beserta pilihan filter. */
export type BoardItem = TicketSummary & { orgId: string; productId: string };
export type BoardOption = { id: string; name: string; code?: string };
export type Board = {
  statuses: TicketStatus[];
  items: BoardItem[];
  truncated: boolean;
  /** Status tujuan yang boleh dipilih dari tiap kolom (aturan yang sama dengan detail tiket). */
  transitions: Partial<Record<TicketStatus, TicketStatus[]>>;
  orgs: BoardOption[];
  products: BoardOption[];
  assignees: BoardOption[];
};

/** Kolom yang sedang menunggu klien (bukan giliran tim) tampil lebih pudar. */
export const WAITING_CLIENT: TicketStatus[] = ["need_info", "awaiting_approval", "ready_for_uat"];

/** GET /dashboard/workload: tiket aktif per assignee; userId kosong = belum di-assign. */
export type WorkloadEntry = {
  userId: string;
  name: string;
  total: number;
  byStatus: Partial<Record<TicketStatus, number>>;
  byPriority: Partial<Record<Priority, number>>;
};
export type Workload = {
  rows: WorkloadEntry[];
  unassigned: WorkloadEntry;
  total: number;
  orgOptions: { id: string; code: string; name: string }[];
};

/** Urutan status aktif, dari yang baru masuk sampai siap dicek klien. */
export const ACTIVE_STATUSES: TicketStatus[] = ["new", "triage", "need_info", "estimating", "awaiting_approval", "in_progress", "in_review", "ready_for_uat"];
