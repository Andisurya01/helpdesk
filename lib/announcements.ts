import type { Locale } from "@/lib/i18n/dict";

export type AnnouncementKind = "incident" | "maintenance" | "info";
export const ANNOUNCEMENT_KINDS: AnnouncementKind[] = ["incident", "maintenance", "info"];

/** Pengumuman di halaman kelola (Super Admin). */
export type Announcement = {
  id: string;
  kind: AnnouncementKind;
  productId: string | null;
  clientProductId: string | null;
  scopeName: string;
  titleId: string;
  titleEn: string;
  bodyId: string;
  bodyEn: string;
  startsAt: string;
  endsAt: string | null;
  closedAt: string | null;
  state: "active" | "upcoming" | "ended";
  createdAt: string;
};

export type AnnouncementList = {
  items: Announcement[];
  products: { id: string; name: string }[];
  clientProducts: { id: string; name: string }[];
};

/** Pengumuman aktif untuk pengguna (portal, form tiket). */
export type ActiveAnnouncement = {
  id: string;
  kind: AnnouncementKind;
  productId: string;
  productName: string;
  clientProductId: string | null;
  titleId: string;
  titleEn: string;
  bodyId: string;
  bodyEn: string;
  startsAt: string;
  endsAt: string | null;
  upcoming: boolean;
};

type Bilingual = { titleId: string; titleEn: string; bodyId: string; bodyEn: string };

/** Judul/isi sesuai bahasa; bila versi Inggris kosong, pakai versi Indonesia. */
export const annTitle = (a: Bilingual, locale: Locale) => (locale === "en" && a.titleEn ? a.titleEn : a.titleId);
export const annBody = (a: Bilingual, locale: Locale) => (locale === "en" && a.bodyEn ? a.bodyEn : a.bodyId);
