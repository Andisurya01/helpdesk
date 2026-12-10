// Tipe knowledge base (helpdesk-api internal/ticket/kb.go).

export type KBLocale = "id" | "en";
export type KBStatus = "draft" | "published";
export type KBVisibility = "public" | "internal";

/** Artikel di daftar pembaca, saran form tiket, dan tab Bantuan. */
export type KBCard = {
  id: string;
  slug: string;
  locale: KBLocale;
  title: string;
  excerpt: string;
  productId: string | null;
  productName: string | null;
  updatedAt: string;
};

export type KBGroup = { productId: string | null; productName: string | null; items: KBCard[] };

export type KBRead = {
  id: string;
  slug: string;
  locale: KBLocale;
  title: string;
  body: string;
  productId: string | null;
  productName: string | null;
  visibility: KBVisibility;
  updatedAt: string;
  translations: { locale: KBLocale; slug: string }[];
};

/** Baris daftar di panel internal. */
export type KBItem = {
  id: string;
  productId: string | null;
  productName: string | null;
  visibility: KBVisibility;
  locale: KBLocale;
  title: string;
  slug: string;
  status: KBStatus;
  updatedAt: string;
  updatedBy: string;
  publishedAt: string | null;
  translationLocale: KBLocale | null;
  canEdit: boolean;
};

export type KBDetail = KBItem & {
  body: string;
  translationOfId: string | null;
  sourceTicketNo: string | null;
  createdBy: string;
  createdAt: string;
  translation: { id: string; locale: KBLocale; title: string; slug: string; status: KBStatus } | null;
};

export type KBList = { items: KBItem[]; products: { id: string; name: string }[]; canGeneral: boolean };

export const otherLocale = (l: KBLocale): KBLocale => (l === "id" ? "en" : "id");

/** Query string dari searchParams halaman, hanya kunci yang dikenal. */
export function kbQuery(sp: Record<string, string | string[] | undefined>, keys: string[]) {
  const q = new URLSearchParams();
  for (const k of keys) {
    const v = sp[k];
    if (typeof v === "string" && v.trim()) q.set(k, v.trim());
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}
