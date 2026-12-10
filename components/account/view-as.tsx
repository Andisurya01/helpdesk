"use client";

import * as React from "react";
import { Eye, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/app/i18n";
import { apiSend } from "@/lib/client-api";

/** Banner selama Super Admin memakai "Lihat sebagai klien" (hanya-baca). */
export function ViewAsBanner({ name, org, byName }: { name: string; org: string; byName: string }) {
  const { d } = useI18n();
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState("");
  async function exit() {
    setPending(true);
    const res = await apiSend("/auth/view-as", {}, "DELETE");
    if (!res.ok) {
      setPending(false);
      setError(res.message);
      return;
    }
    // Muat ulang penuh: semua data di memori milik klien tadi.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/internal/klien");
  }
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1.5 bg-primary px-3 py-2 text-sm text-on-primary md:px-4">
      <Eye className="size-4 shrink-0" />
      <p className="min-w-0 flex-1">
        <span className="font-medium">{d.viewAs.banner(name, org)}</span> <span className="opacity-80">{d.viewAs.readOnly(byName)}</span>
        {error && <span className="ml-2 font-medium">{error}</span>}
      </p>
      <Button size="sm" variant="secondary" disabled={pending} onClick={exit}>
        <LogOut />
        {d.viewAs.exit}
      </Button>
    </div>
  );
}

/** Tombol di daftar user klien (Super Admin): buka portal persis seperti user ini. */
export function ViewAsButton({ userId, name }: { userId: string; name: string }) {
  const { d } = useI18n();
  const [pending, setPending] = React.useState(false);
  async function start() {
    setPending(true);
    const res = await apiSend("/auth/view-as", { userId });
    if (!res.ok) {
      setPending(false);
      window.alert(res.message);
      return;
    }
    // Muat ulang penuh: sesi kini memakai data klien, termasuk bahasa dan menu.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }
  return (
    <Button size="sm" variant="ghost" disabled={pending} onClick={start} aria-label={d.viewAs.buttonFor(name)} title={d.viewAs.button}>
      <Eye />
    </Button>
  );
}
