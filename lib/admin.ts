// Tipe data induk dari helpdesk-api (/admin/*, khusus Super Admin) dan label tampilannya.
import type { Contract } from "@/lib/contracts";

export type OrgStatus = "active" | "locked" | "inactive";
export type ClientRole = "admin" | "member" | "viewer";
export type UserStatus = "invited" | "active" | "inactive";

export type ProductKind = "own" | "custom";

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
  contracts: Contract[];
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
  slaPolicies: { id: string; name: string }[];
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
