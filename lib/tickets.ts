// Tipe data tiket dari helpdesk-api (/tickets) dan label tampilannya.
import type { Priority, TicketStatus } from "@/lib/ticket-status";
import type { ContractInfo } from "@/lib/contracts";
import type { GitInfo, GitRef } from "@/lib/git";

export const TICKET_TYPES = ["bug", "revision", "feature", "question"] as const;
export type TicketType = (typeof TICKET_TYPES)[number];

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
  /** Asal laporan: portal | widget | internal. */
  source?: "portal" | "widget" | "internal";
  /** Hanya untuk tim internal. */
  outOfContract?: boolean;
  sla?: SlaStatus;
};

export type SlaState = "ok" | "warning" | "breached" | "paused" | "met" | "missed";

export type SlaStatus = {
  state: SlaState;
  target: "first_response" | "resolution" | "";
  dueAt: string | null;
  firstResponseDueAt: string;
  firstRespondedAt: string | null;
  firstResponseBreached: boolean;
  resolutionDueAt: string;
  resolutionBreached: boolean;
  firstResponseMinutes: number;
  resolutionMinutes: number;
  aroundTheClock: boolean;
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
  /** Gambar hasil coretan di browser. */
  annotated?: boolean;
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
  /** Pesan kind "git": rincian commit/PR (internal saja). */
  git?: GitInfo;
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
  estimate: boolean;
  skipEstimate: boolean;
  approve: boolean;
  rate: boolean;
  followUp: boolean;
  affected: boolean;
  watch: boolean;
  labels: boolean;
  timeLog: boolean;
  addSecret: boolean;
  revealSecret: boolean;
  /** Fase 3 (internal). */
  relate?: boolean;
  merge?: boolean;
  issue?: boolean;
  release?: boolean;
};

export type Label = { id: string; name: string; color: string | null };
export type TimeLog = { id: string; userId: string; userName: string; workDate: string; minutes: number; note: string | null; createdAt: string };
export type SecretInfo = { id: string; label: string; createdBy: Person | null; createdAt: string; purgedAt: string | null };
export type ReplyTemplate = {
  id: string;
  title: string;
  bodyId: string;
  bodyEn: string;
  productId: string | null;
  productName: string | null;
  setsStatus: TicketStatus | null;
  shared: boolean;
  createdBy: string;
  creatorName: string;
  editable: boolean;
  updatedAt: string;
};

export type TicketLink = { kind: "follow_up_of" | "follow_up" | "related"; ticketNo: string; title: string; status: TicketStatus };
export type Rating = { value: "up" | "down"; comment: string | null; createdAt: string };

export type Estimate = {
  hours: number;
  amount: number | null;
  note: string | null;
  countsAgainstQuota: boolean;
  overQuota: boolean;
  estimatedAt: string;
  estimatedBy: Person | null;
  decision: "approved" | "rejected" | null;
  decidedAt: string | null;
  decidedBy: Person | null;
  decisionNote: string | null;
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
  outOfHours: boolean;
  /** Kontrak tiket; hanya untuk tim internal dan Admin Klien. */
  contract?: ContractInfo;
  estimate?: Estimate;
  revisionMode: "" | "free" | "quota" | "paid";
  links: TicketLink[];
  rating: Rating | null;
  meAffected: boolean;
  customFields: CustomValue[];
  secrets: SecretInfo[];
  watching: boolean;
  /** Hanya internal. */
  labels?: Label[];
  watchers?: Person[];
  timeLogs?: TimeLog[];
  totalMinutes?: number;
  productId?: string;
  reporterLocale?: "id" | "en";
  /** Fase 3: Issue Induk (internal saja) dan gabung. */
  issue?: IssueRef;
  mergedInto: TicketRef | null;
  mergedFrom: TicketRef[] | null;
  /** Rilis tiket; klien hanya menerimanya setelah terpasang di production PT-nya (tanpa id/status). */
  release?: ReleaseRef;
  /** Commit/PR GitHub yang menyebut tiket ini (internal saja). */
  gitRefs?: GitRef[];
};

export type ReleaseRef = { id?: string; version: string; status?: string; deployedAt: string | null };
export type IssueRef = { id: string; title: string; status: "open" | "resolved" };
export type TicketRef = { ticketNo: string; title: string; status: TicketStatus };

export type CustomField = {
  key: string;
  labelId: string;
  labelEn: string;
  type: "text" | "number" | "date" | "select";
  options: string[];
  required: boolean;
  types: TicketType[];
};
export type CustomValue = { key: string; labelId: string; labelEn: string; type: CustomField["type"]; value: string | number };
export type ProductOption = { id: string; name: string; orgCode: string; orgName: string; fields?: CustomField[] };
export type Option = { id: string; name: string };

/** Susun query string dari objek; nilai kosong dibuang. */
export function qs(params: Record<string, string | number | undefined | null>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : "";
}
