// Alamat helpdesk-api.
// - Di browser: NEXT_PUBLIC_API_URL (dibaca saat build).
// - Di server Next.js: API_URL bila ada (mis. alamat internal di VPS), selain itu sama dengan yang publik.
export const PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8095";
export const SERVER_API_URL = process.env.API_URL ?? PUBLIC_API_URL;

export const SESSION_COOKIE = "hd_session";

/** Login dev (tanpa Google) hanya ditampilkan bila API juga mengaktifkan DEV_LOGIN. */
export const DEV_LOGIN = process.env.NEXT_PUBLIC_DEV_LOGIN === "true";

/** Masuk lewat tautan email (magic link). Bawaan aktif; samakan dengan MAGIC_LINK di API. */
export const MAGIC_LINK = process.env.NEXT_PUBLIC_MAGIC_LINK !== "false";

export type Me = {
  user: {
    id: string;
    email: string;
    name: string;
    avatarUrl: string | null;
    userType: "internal" | "client";
    internalRole: "super_admin" | "developer" | null;
    clientRole: "admin" | "member" | "viewer" | null;
    locale: "id" | "en";
    timezone: string;
    /** Terisi selama Super Admin memakai "Lihat sebagai klien" (hanya-baca). */
    viewAs?: { byName: string };
  };
  organization: { id: string; code: string; name: string } | null;
};

export const ROLE_LABEL: Record<string, string> = {
  super_admin: "Super Admin",
  developer: "Developer",
  admin: "Admin Klien",
  member: "Anggota",
  viewer: "Pemantau",
};
