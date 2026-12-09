// Tipe data induk dari helpdesk-api (/admin/*, khusus Super Admin) dan label tampilannya.

export type OrgStatus = "active" | "locked" | "inactive";
export type ClientRole = "admin" | "member" | "viewer";
export type UserStatus = "invited" | "active" | "inactive";

export const ORG_STATUS_LABEL: Record<OrgStatus, string> = {
  active: "Aktif",
  locked: "Dikunci",
  inactive: "Nonaktif",
};

export const ORG_STATUS_HINT: Record<OrgStatus, string> = {
  active: "Klien bisa masuk dan membuat tiket.",
  locked: "Semua akun PT ini tidak bisa masuk sementara, mis. karena tunggakan.",
  inactive: "Bukan klien lagi. Riwayat tetap tersimpan.",
};

export const CLIENT_ROLE_LABEL: Record<ClientRole, string> = {
  admin: "Admin Klien",
  member: "Anggota",
  viewer: "Pemantau",
};

export const CLIENT_ROLE_HINT: Record<ClientRole, string> = {
  admin: "Kelola akun PT, lihat semua tiket, setujui estimasi. Maksimal 2 per PT.",
  member: "Buat dan ikuti tiket di produk yang dipilih.",
  viewer: "Hanya melihat tiket di produk yang dipilih.",
};

export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  invited: "Belum pernah masuk",
  active: "Aktif",
  inactive: "Nonaktif",
};

export const PRODUCT_KIND_LABEL = { own: "Produk sendiri", custom: "Custom" } as const;
export type ProductKind = keyof typeof PRODUCT_KIND_LABEL;

export type OrgSummary = {
  id: string;
  code: string;
  name: string;
  status: OrgStatus;
  maxUsers: number | null;
  userCount: number;
  productCount: number;
  openTickets: number;
  createdAt: string;
};

export type ClientProduct = {
  id: string;
  productId: string;
  productName: string;
  productKind: ProductKind;
  productionUrl: string | null;
  stagingUrl: string | null;
  installedVersion: string | null;
  goLiveDate: string | null;
  status: "active" | "inactive";
  openTickets: number;
};

export type OrgUser = {
  id: string;
  name: string;
  email: string;
  role: ClientRole;
  status: UserStatus;
  lastLoginAt: string | null;
  productIds: string[];
  emailLocked: boolean;
};

export type OrgDetail = OrgSummary & {
  address: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  allowedEmailDomains: string[];
  codeLocked: boolean;
  clientProducts: ClientProduct[];
  users: OrgUser[];
  availableProducts: { id: string; name: string; kind: ProductKind }[];
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  kind: ProductKind;
  ownerOrg: { id: string; code: string; name: string } | null;
  description: string | null;
  archived: boolean;
  orgCount: number;
  createdAt: string;
};

/** "PT, PT Lain" ↔ ["pt", "pt lain"]: domain email diketik dipisah koma atau spasi. */
export function parseDomains(s: string) {
  return s
    .split(/[\s,;]+/)
    .map((d) => d.trim())
    .filter(Boolean);
}
