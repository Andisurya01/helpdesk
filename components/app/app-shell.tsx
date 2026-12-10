"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { ChevronRight, Languages, LogOut, PanelLeft, PanelLeftClose, PanelLeftOpen, Search, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import {
  Dialog,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  SheetContent,
  Tooltip,
  TooltipProvider,
} from "@/components/ui/overlay";
import { ThemeToggle } from "@/components/app/theme";
import { NotificationBell } from "@/components/app/notification-bell";
import { CommandPalette, useCommandPalette } from "@/components/app/command-palette";
import { rememberLocale, useI18n } from "@/components/app/i18n";
import { apiSend } from "@/lib/client-api";
import type { Locale } from "@/lib/i18n/dict";
import { activeHref, fallbackLabel, internalNav, portalNav, type NavConfig, type NavItem } from "@/lib/nav";
import { setStoredValue, useMediaQuery, useStoredValue } from "@/lib/use-browser-state";
import { cn } from "@/lib/utils";
import { PUBLIC_API_URL } from "@/lib/api";

/** Cabut sesi di API, lalu muat ulang ke /masuk (sekaligus membuang cache sesi di browser). */
async function logout() {
  try {
    await fetch(`${PUBLIC_API_URL}/auth/logout`, { method: "POST", credentials: "include" });
  } finally {
    // Sengaja muat ulang penuh (bukan router.push) supaya data sesi yang tersimpan di memori browser ikut hilang.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/masuk");
  }
}

/** Ganti bahasa dari menu akun, lalu muat ulang supaya data user yang tersimpan di memori ikut segar. */
async function switchLanguage(name: string, locale: Locale) {
  const res = await apiSend("/me/profile", { name, locale }, "PUT");
  if (!res.ok) return;
  rememberLocale(locale);
  window.location.reload();
}

const COLLAPSE_KEY = "hd-sidebar";
type CollapsePref = "auto" | "true" | "false";

export type ShellIdentity = {
  /** Kode PT (portal) atau kosong (internal). */
  orgCode?: string;
  title: string;
  subtitle?: string;
};

type AppShellProps = {
  variant: "portal" | "internal";
  role: string;
  identity: ShellIdentity;
  user: { name: string; email: string; avatarUrl?: string | null };
  /** Pita di atas layar, mis. mode "Lihat sebagai klien". */
  banner?: React.ReactNode;
  children: React.ReactNode;
};

export function AppShell({ variant, role, identity, user, banner, children }: AppShellProps) {
  const { d, tr, locale } = useI18n();
  const config = variant === "portal" ? portalNav : internalNav;
  const pathname = usePathname();
  const current = activeHref(pathname, config);

  const saved = useStoredValue(COLLAPSE_KEY);
  const pref: CollapsePref = saved === "true" || saved === "false" ? saved : "auto";
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const isMobile = useMediaQuery("(max-width: 767.98px)");
  const isTablet = useMediaQuery("(min-width: 768px) and (max-width: 1279.98px)");
  const collapsed = pref === "true" || (pref === "auto" && isTablet);

  const toggleCollapse = () => setStoredValue(COLLAPSE_KEY, collapsed ? "false" : "true");

  const sidebarProps = { config, role, identity, current, variant };
  const palette = useCommandPalette();
  const pages = React.useMemo(
    () => [...config.main.flatMap((s) => s.items), ...config.footer].filter((i) => !i.roles || i.roles.includes(role)),
    [config, role],
  );

  return (
    <TooltipProvider>
      <div
        data-collapsed={pref}
        data-density={variant === "portal" ? "comfortable" : "compact"}
        className="flex min-h-dvh bg-page text-fg"
      >
        <aside
          aria-label={d.shell.mainNav}
          className="sticky top-0 hidden h-dvh w-(--sidebar-w) shrink-0 flex-col border-r print:hidden! border-line bg-sidebar transition-[width] duration-200 md:flex collapsed:w-(--sidebar-w-collapsed)"
        >
          <SidebarBody {...sidebarProps} collapsed={collapsed}>
            <NavButton
              label={collapsed ? d.shell.expand : d.shell.collapse}
              icon={collapsed ? PanelLeftOpen : PanelLeftClose}
              collapsed={collapsed}
              onClick={toggleCollapse}
            />
          </SidebarBody>
        </aside>

        <Dialog open={drawerOpen && isMobile} onOpenChange={setDrawerOpen}>
          <SheetContent side="left" aria-describedby={undefined}>
            <DialogPrimitive.Title className="sr-only">{d.shell.menu}</DialogPrimitive.Title>
            <SidebarBody {...sidebarProps} collapsed={false} onNavigate={() => setDrawerOpen(false)} />
          </SheetContent>
        </Dialog>

        <div className="flex min-w-0 flex-1 flex-col">
          {banner}
          <header className="sticky top-0 z-20 flex h-topbar print:hidden shrink-0 items-center gap-2 border-b border-line bg-page/90 px-3 backdrop-blur-md md:px-4">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Menu"
              onClick={() => (isMobile ? setDrawerOpen(true) : toggleCollapse())}
            >
              <PanelLeft />
            </Button>
            <nav aria-label={d.shell.location} className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-sm text-fg-2">
              <span className="hidden sm:inline">{variant === "portal" ? identity.title : d.shell.internal}</span>
              <ChevronRight className="hidden size-3.5 text-fg-3 sm:block" />
              <span className="truncate font-medium text-fg">{current ? tr(current.label) : fallbackLabel(pathname)}</span>
            </nav>
            <button
              type="button"
              className="ml-auto flex h-control-sm items-center gap-2 rounded-md border border-line bg-surface px-2 text-fg-3 hover:border-line-strong sm:w-60 sm:pl-2.5"
              aria-label={d.shell.search}
              aria-keyshortcuts="Control+K"
              onClick={() => palette.setOpen(true)}
            >
              <Search className="size-4" />
              <span className="hidden text-sm sm:inline">{variant === "portal" ? d.shell.searchPortal : d.shell.searchInternal}</span>
              <Kbd className="ml-auto hidden sm:inline-flex">Ctrl K</Kbd>
            </button>
            <CommandPalette open={palette.open} onOpenChange={palette.setOpen} variant={variant} pages={pages} />
            <ThemeToggle />
            <NotificationBell allHref={variant === "portal" ? "/notifikasi" : "/internal/notifikasi"} />
            <DropdownMenu>
              <DropdownMenuTrigger className="rounded-full focus-visible:shadow-ring" aria-label={d.shell.accountMenu}>
                <Avatar name={user.name} src={user.avatarUrl} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  <span className="block text-sm text-fg">{user.name}</span>
                  {user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void switchLanguage(user.name, locale === "id" ? "en" : "id")}>
                  <Languages />
                  {locale === "id" ? "English" : "Bahasa Indonesia"}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={logout}>
                  <LogOut />
                  {d.shell.logout}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>
          <main className="flex min-w-0 flex-1 flex-col">{children}</main>
        </div>
      </div>
    </TooltipProvider>
  );
}

function SidebarBody({
  config,
  role,
  identity,
  current,
  variant,
  collapsed,
  onNavigate,
  children,
}: {
  config: NavConfig;
  role: string;
  identity: ShellIdentity;
  current?: NavItem;
  variant: "portal" | "internal";
  collapsed: boolean;
  /** Dipanggil saat menu diklik (menutup drawer di HP). */
  onNavigate?: () => void;
  children?: React.ReactNode;
}) {
  const { tr } = useI18n();
  const allowed = (i: NavItem) => !i.roles || i.roles.includes(role);
  const label = "collapsed:hidden";

  return (
    <div className="flex h-full flex-col gap-0.5 overflow-y-auto overflow-x-hidden px-2 py-2.5">
      {/* Logo pemilik: menyusul. */}
      <div className="mb-1.5 flex h-9 items-center gap-2 px-1.5 collapsed:justify-center collapsed:px-0">
        <span className="grid size-6 shrink-0 place-items-center rounded-md border border-dashed border-line-strong text-[9px] text-fg-3">
          logo
        </span>
        <span className={cn("font-medium", label)}>Helpdesk</span>
      </div>

      <div className="mb-2 flex items-center gap-2 rounded-lg border border-line bg-surface p-1.5 shadow-xs collapsed:justify-center collapsed:px-0">
        <span className="grid size-6 shrink-0 place-items-center rounded-md bg-subtle text-[10px] font-medium text-fg-2 [&_svg]:size-3.5">
          {variant === "portal" ? identity.orgCode : <Shield />}
        </span>
        <span className={cn("min-w-0", label)}>
          <span className="block truncate font-medium">{identity.title}</span>
          {identity.subtitle && <span className="block truncate text-xs text-fg-3">{identity.subtitle}</span>}
        </span>
      </div>

      {config.main.map((section, si) => {
        const items = section.items.filter(allowed);
        if (!items.length) return null;
        return (
          <div key={si} className="flex flex-col gap-0.5">
            {section.label && (
              <div className={cn("whitespace-nowrap px-2 pb-1 pt-3 text-xs text-fg-3", label)}>{tr(section.label)}</div>
            )}
            {section.label && <div className="mx-2 my-2 hidden h-px bg-line collapsed:block" />}
            {items.map((item) => (
              <NavLink key={item.href} item={item} active={current?.href === item.href} collapsed={collapsed} onNavigate={onNavigate} />
            ))}
          </div>
        );
      })}

      <div className="flex-1" />
      {config.footer.filter(allowed).map((item) => (
        <NavLink key={item.href} item={item} active={current?.href === item.href} collapsed={collapsed} onNavigate={onNavigate} />
      ))}
      {children}
    </div>
  );
}

const navItemClass =
  "flex h-8 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-md px-2.5 text-sm text-fg-2 transition-colors hover:bg-hover hover:text-fg focus-visible:shadow-ring aria-[current=page]:bg-active aria-[current=page]:font-medium aria-[current=page]:text-fg collapsed:justify-center collapsed:px-0 [&_svg]:size-4";

function NavLink({
  item,
  active,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const { tr } = useI18n();
  const text = tr(item.label);
  return (
    <Tooltip content={text} disabled={!collapsed}>
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-label={text}
        aria-current={active ? "page" : undefined}
        className={navItemClass}
      >
        <Icon />
        <span className="collapsed:hidden">{text}</span>
      </Link>
    </Tooltip>
  );
}

function NavButton({
  label,
  icon: Icon,
  collapsed,
  onClick,
}: {
  label: string;
  icon: React.ComponentType;
  collapsed: boolean;
  onClick: () => void;
}) {
  return (
    <Tooltip content={label} disabled={!collapsed}>
      <button type="button" onClick={onClick} aria-label={label} className={navItemClass}>
        <Icon />
        <span className="collapsed:hidden">{label}</span>
      </button>
    </Tooltip>
  );
}
