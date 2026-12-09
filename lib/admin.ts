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
  developerAccess: AccessGrant[];
  developers: DeveloperOption[];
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

// ---------- Tim internal dan akses developer ----------

export type InternalRole = "super_admin" | "developer";

export const INTERNAL_ROLE_LABEL: Record<InternalRole, string> = {
  super_admin: "Super Admin",
  developer: "Developer",
};

export const INTERNAL_ROLE_HINT: Record<InternalRole, string> = {
  super_admin: "Semua hal: PT, produk, akun siapa pun, dan semua tiket.",
  developer: "Hanya tiket di PT atau produk yang ditugaskan kepadanya.",
};

/** Satu akses aktif. scope "organization" = semua produk PT, "product" = satu Produk Klien. */
export type AccessGrant = {
  id: string;
  scope: "organization" | "product";
  organizationId: string;
  orgCode: string;
  orgName: string;
  clientProductId: string | null;
  productName: string | null;
  userId: string;
  userName: string;
  userEmail: string;
  userStatus: UserStatus;
  grantedAt: string;
};

export type DeveloperOption = { id: string; name: string; email: string; status: UserStatus };

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: InternalRole;
  status: UserStatus;
  lastLoginAt: string | null;
  emailLocked: boolean;
  isSelf: boolean;
  openTickets: number;
  access: AccessGrant[];
};

/** "PT, PT Lain" ↔ ["pt", "pt lain"]: domain email diketik dipisah koma atau spasi. */
export function parseDomains(s: string) {
  return s
    .split(/[\s,;]+/)
    .map((d) => d.trim())
    .filter(Boolean);
}

/** Data halaman Pengguna di portal (GET /org/users, khusus Admin Klien). */
export type OrgUsersView = {
  maxUsers: number | null;
  userCount: number;
  adminCount: number;
  maxAdmins: number;
  allowedEmailDomains: string[];
  users: OrgUser[];
  products: { id: string; name: string }[];
};
