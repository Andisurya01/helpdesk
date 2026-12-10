import {
  BookOpen,
  Building2,
  ChartNoAxesColumn,
  CircleUserRound,
  FileText,
  House,
  Inbox,
  Layers,
  type LucideIcon,
  Megaphone,
  Package,
  Rocket,
  Settings,
  SquareKanban,
  Ticket,
  Users,
} from "lucide-react";
import type { Text } from "@/lib/i18n/dict";

export type NavItem = {
  href: string;
  label: Text;
  icon: LucideIcon;
  /** Peran yang boleh melihat menu ini; kosong = semua. */
  roles?: string[];
};
export type NavSection = { label?: Text; items: NavItem[] };
export type NavConfig = { main: NavSection[]; footer: NavItem[] };

export const portalNav: NavConfig = {
  main: [
    {
      items: [
        { href: "/", label: { id: "Beranda", en: "Home" }, icon: House },
        { href: "/tiket", label: { id: "Tiket", en: "Tickets" }, icon: Ticket },
        { href: "/produk", label: { id: "Produk", en: "Products" }, icon: Package },
        { href: "/bantuan", label: { id: "Bantuan", en: "Help" }, icon: BookOpen },
      ],
    },
    {
      label: { id: "Perusahaan", en: "Company" },
      items: [
        { href: "/pengguna", label: { id: "Pengguna", en: "Users" }, icon: Users, roles: ["admin"] },
        { href: "/kontrak", label: { id: "Kontrak", en: "Contracts" }, icon: FileText, roles: ["admin"] },
        { href: "/laporan", label: { id: "Laporan", en: "Reports" }, icon: ChartNoAxesColumn, roles: ["admin"] },
      ],
    },
  ],
  footer: [{ href: "/profil", label: { id: "Profil", en: "Profile" }, icon: CircleUserRound }],
};

export const internalNav: NavConfig = {
  main: [
    {
      label: { id: "Kerja", en: "Work" },
      items: [
        { href: "/internal", label: { id: "Inbox", en: "Inbox" }, icon: Inbox },
        { href: "/internal/kanban", label: { id: "Kanban", en: "Kanban" }, icon: SquareKanban },
        { href: "/internal/dashboard", label: { id: "Dashboard", en: "Dashboard" }, icon: ChartNoAxesColumn },
        { href: "/internal/issue", label: { id: "Issue induk", en: "Parent issues" }, icon: Layers },
        { href: "/internal/rilis", label: { id: "Rilis", en: "Releases" }, icon: Rocket },
      ],
    },
    {
      label: { id: "Data", en: "Data" },
      items: [
        { href: "/internal/klien", label: { id: "Klien", en: "Clients" }, icon: Building2, roles: ["super_admin"] },
        { href: "/internal/produk", label: { id: "Produk", en: "Products" }, icon: Package, roles: ["super_admin"] },
        { href: "/internal/pengumuman", label: { id: "Pengumuman", en: "Announcements" }, icon: Megaphone, roles: ["super_admin"] },
        { href: "/internal/bantuan", label: { id: "Bantuan", en: "Help articles" }, icon: BookOpen },
        { href: "/internal/laporan", label: { id: "Laporan", en: "Reports" }, icon: FileText },
      ],
    },
  ],
  footer: [{ href: "/internal/pengaturan", label: { id: "Pengaturan", en: "Settings" }, icon: Settings }],
};

// Halaman awal tiap bagian hanya aktif bila alamatnya persis sama; menu lain juga aktif untuk sub-halamannya.
const EXACT_ONLY = new Set(["/", "/internal"]);

// Halaman tanpa menu sendiri yang menginduk ke menu lain, mis. detail tiket internal → Inbox.
const PARENT: [prefix: string, href: string][] = [["/internal/tiket/", "/internal"]];

/** Menu aktif = href terpanjang yang cocok dengan path. */
export function activeHref(pathname: string, config: NavConfig) {
  const parent = PARENT.find(([prefix]) => pathname.startsWith(prefix));
  if (parent) pathname = parent[1];
  const all = [...config.main.flatMap((s) => s.items), ...config.footer];
  return all
    .filter((i) => pathname === i.href || (!EXACT_ONLY.has(i.href) && pathname.startsWith(i.href + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

/** Label untuk breadcrumb bila halaman tidak punya menu sendiri, mis. /internal/dev/komponen → "Komponen". */
export function fallbackLabel(pathname: string) {
  const last = decodeURIComponent(pathname.split("/").filter(Boolean).pop() ?? "");
  if (/^[A-Z0-9]{2,6}-\d+$/.test(last)) return last; // nomor tiket, mis. PTA-0012
  return last ? last.charAt(0).toUpperCase() + last.slice(1).replace(/-/g, " ") : "";
}
