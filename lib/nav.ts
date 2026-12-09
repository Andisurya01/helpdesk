import {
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

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Peran yang boleh melihat menu ini; kosong = semua. */
  roles?: string[];
};
export type NavSection = { label?: string; items: NavItem[] };
export type NavConfig = { main: NavSection[]; footer: NavItem[] };

export const portalNav: NavConfig = {
  main: [
    {
      items: [
        { href: "/", label: "Beranda", icon: House },
        { href: "/tiket", label: "Tiket", icon: Ticket },
        { href: "/produk", label: "Produk", icon: Package },
      ],
    },
    {
      label: "Perusahaan",
      items: [
        { href: "/pengguna", label: "Pengguna", icon: Users, roles: ["admin"] },
        { href: "/kontrak", label: "Kontrak", icon: FileText, roles: ["admin"] },
      ],
    },
  ],
  footer: [{ href: "/profil", label: "Profil", icon: CircleUserRound }],
};

export const internalNav: NavConfig = {
  main: [
    {
      label: "Kerja",
      items: [
        { href: "/internal", label: "Inbox", icon: Inbox },
        { href: "/internal/kanban", label: "Kanban", icon: SquareKanban },
        { href: "/internal/dashboard", label: "Dashboard", icon: ChartNoAxesColumn },
        { href: "/internal/issue", label: "Issue induk", icon: Layers },
        { href: "/internal/rilis", label: "Rilis", icon: Rocket },
      ],
    },
    {
      label: "Data",
      items: [
        { href: "/internal/klien", label: "Klien", icon: Building2, roles: ["super_admin"] },
        { href: "/internal/produk", label: "Produk", icon: Package, roles: ["super_admin"] },
        { href: "/internal/pengumuman", label: "Pengumuman", icon: Megaphone, roles: ["super_admin"] },
        { href: "/internal/laporan", label: "Laporan", icon: FileText, roles: ["super_admin"] },
      ],
    },
  ],
  footer: [{ href: "/internal/pengaturan", label: "Pengaturan", icon: Settings }],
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
