// Status tiket dan cara menampilkannya. Satu sumber untuk portal klien dan panel internal.
// Lihat PRD bagian "Alur status" dan TAMPILAN.md bagian "Status dan prioritas tanpa warna".

export const TICKET_STATUSES = [
  "new",
  "triage",
  "need_info",
  "estimating",
  "awaiting_approval",
  "in_progress",
  "in_review",
  "ready_for_uat",
  "resolved",
  "cancelled",
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export type Locale = "id" | "en";
export type Audience = "client" | "internal";

/** Gaya badge: solid = butuh tindakan klien, outline = sedang dikerjakan, subtle = diam, muted = batal. */
export type StatusTone = "solid" | "outline" | "subtle" | "muted";
export type StatusIcon = "dot" | "half" | "empty" | "check" | "cross";

type Display = { label: Record<Locale, string>; tone: StatusTone; icon: StatusIcon };

// Label untuk klien: beberapa status internal digabung supaya klien hanya melihat hal yang relevan.
const CLIENT: Record<TicketStatus, Display> = {
  new: { label: { id: "Diterima", en: "Received" }, tone: "subtle", icon: "empty" },
  triage: { label: { id: "Diterima", en: "Received" }, tone: "subtle", icon: "empty" },
  estimating: { label: { id: "Diterima", en: "Received" }, tone: "subtle", icon: "empty" },
  need_info: { label: { id: "Menunggu jawaban Anda", en: "Waiting for your reply" }, tone: "solid", icon: "dot" },
  awaiting_approval: { label: { id: "Menunggu persetujuan Anda", en: "Waiting for your approval" }, tone: "solid", icon: "dot" },
  in_progress: { label: { id: "Sedang dikerjakan", en: "In progress" }, tone: "outline", icon: "half" },
  in_review: { label: { id: "Sedang dikerjakan", en: "In progress" }, tone: "outline", icon: "half" },
  ready_for_uat: { label: { id: "Silakan dicek", en: "Please verify" }, tone: "solid", icon: "dot" },
  resolved: { label: { id: "Selesai", en: "Resolved" }, tone: "subtle", icon: "check" },
  cancelled: { label: { id: "Dibatalkan", en: "Cancelled" }, tone: "muted", icon: "cross" },
};

// Label untuk tim internal: setiap status tampil apa adanya.
const INTERNAL: Record<TicketStatus, Display> = {
  new: { label: { id: "Baru", en: "New" }, tone: "outline", icon: "empty" },
  triage: { label: { id: "Ditinjau", en: "Triage" }, tone: "subtle", icon: "empty" },
  need_info: { label: { id: "Butuh info", en: "Need info" }, tone: "subtle", icon: "dot" },
  estimating: { label: { id: "Estimasi", en: "Estimating" }, tone: "subtle", icon: "half" },
  awaiting_approval: { label: { id: "Menunggu persetujuan", en: "Awaiting approval" }, tone: "subtle", icon: "dot" },
  in_progress: { label: { id: "Dikerjakan", en: "In progress" }, tone: "outline", icon: "half" },
  in_review: { label: { id: "Review", en: "In review" }, tone: "outline", icon: "half" },
  ready_for_uat: { label: { id: "Siap UAT", en: "Ready for UAT" }, tone: "subtle", icon: "dot" },
  resolved: { label: { id: "Selesai", en: "Resolved" }, tone: "subtle", icon: "check" },
  cancelled: { label: { id: "Dibatalkan", en: "Cancelled" }, tone: "muted", icon: "cross" },
};

export function statusDisplay(status: TicketStatus, audience: Audience, locale: Locale = "id") {
  const d = (audience === "client" ? CLIENT : INTERNAL)[status];
  return { label: d.label[locale], tone: d.tone, icon: d.icon };
}

/** Status yang sedang menunggu klien: SLA dijeda dan kolom kanban dipudarkan. */
export const WAITING_ON_CLIENT: ReadonlySet<TicketStatus> = new Set(["need_info", "awaiting_approval", "ready_for_uat"]);

export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PRIORITY_LABEL: Record<Priority, Record<Locale, string>> = {
  low: { id: "Rendah", en: "Low" },
  medium: { id: "Sedang", en: "Medium" },
  high: { id: "Tinggi", en: "High" },
  urgent: { id: "Darurat", en: "Urgent" },
};
