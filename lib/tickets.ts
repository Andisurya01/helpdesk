// Tipe data tiket dari helpdesk-api (/tickets) dan label tampilannya.
import type { Priority, TicketStatus } from "@/lib/ticket-status";

export const TICKET_TYPES = ["bug", "revision", "feature", "question"] as const;
export type TicketType = (typeof TICKET_TYPES)[number];

export const TYPE_LABEL: Record<TicketType, string> = {
  bug: "Bug",
  revision: "Revisi",
  feature: "Fitur baru",
  question: "Pertanyaan",
};

export const TYPE_HINT: Record<TicketType, string> = {
  bug: "Ada yang rusak atau tidak berjalan semestinya.",
  revision: "Ubah sesuatu yang sudah ada.",
  feature: "Tambah kemampuan baru.",
  question: "Tanya cara pakai atau minta penjelasan.",
};

export const PRIORITY_HINT: Record<Priority, string> = {
  low: "Bisa menunggu, tidak mengganggu pekerjaan.",
  medium: "Mengganggu, tapi masih ada jalan lain.",
  high: "Pekerjaan penting terhambat.",
  urgent: "Production tidak bisa dipakai sama sekali.",
};

export const CANCEL_REASON_LABEL: Record<string, string> = {
  invalid: "Bukan masalah / tidak valid",
  duplicate: "Duplikat",
  rejected: "Ditolak",
};

export type Person = { id: string | null; name: string; support: boolean };

export type TicketSummary = {
  ticketNo: string;
  title: string;
  type: TicketType;
  priority: Priority;
  status: TicketStatus;
  productName: string;
  orgCode: string;
  orgName: string;
  reporter: Person;
  assignee?: Person;
  affectedCount: number;
  createdAt: string;
  lastActivityAt: string;
};

export type TicketList = { items: TicketSummary[]; total: number; page: number; pageSize: number };

export type TicketCounts = {
  open: number;
  waitingOnClient: number;
  inProgress: number;
  resolvedThisMonth: number;
  unassigned: number;
  mine: number;
  urgent: number;
};

export type Attachment = {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  /** URL unduhan bertanda tangan dari API, berlaku 1 jam. */
  url: string;
};

/** Batas lampiran, sama dengan bawaan helpdesk-api (MAX_UPLOAD_MB, 5 file sekali kirim). Server tetap yang memutuskan. */
export const MAX_FILES = 5;
export const MAX_FILE_MB = 20;
export const ACCEPTED_EXT = [
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".mp4", ".webm", ".mov", ".pdf",
  ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".log", ".csv", ".zip",
];

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

export type TicketMessage = {
  id: string;
  kind: "message" | "system" | "auto_reply" | "git";
  visibility: "public" | "internal";
  body: string;
  author: Person | null;
  createdAt: string;
  attachments: Attachment[];
  /** Hanya pada catatan internal: siapa yang di-mention. */
  mentions?: Option[];
};

export type TicketEvent = {
  type: string;
  actor: Person | null;
  old: Record<string, unknown> | null;
  new: Record<string, unknown> | null;
  createdAt: string;
};

export type TicketPermissions = {
  reply: boolean;
  internalNote: boolean;
  assign: boolean;
  editPriority: boolean;
  transitions: TicketStatus[];
  noteRequired: TicketStatus[];
};

export type TicketDetail = TicketSummary & {
  id: string;
  clientProductId: string;
  description: string;
  environment: "production" | "staging" | null;
  pageUrl: string | null;
  steps: string | null;
  expected: string | null;
  actual: string | null;
  clientInfo?: Record<string, unknown>;
  closeReason: string | null;
  resolvedAt: string | null;
  waitingSince: string | null;
  attachments: Attachment[];
  messages: TicketMessage[];
  events: TicketEvent[];
  permissions: TicketPermissions;
};

export type ProductOption = { id: string; name: string; orgCode: string; orgName: string };
export type Option = { id: string; name: string };

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});
const shortFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

/** "9 Des 2026, 14.05" (WIB). */
export function formatDateTime(iso: string) {
  return dateFmt.format(new Date(iso));
}

/** "9 Des" (WIB), untuk kolom daftar. */
export function formatShortDate(iso: string) {
  return shortFmt.format(new Date(iso));
}

/** Susun query string dari objek; nilai kosong dibuang. */
export function qs(params: Record<string, string | number | undefined | null>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : "";
}
