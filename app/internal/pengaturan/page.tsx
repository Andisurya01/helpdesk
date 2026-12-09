import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { getCurrentUser } from "@/lib/session";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Pengaturan", "Settings");

type Item = { href?: string; title: string; description: string; superAdmin?: boolean };

// Bagian yang belum dibangun tampil sebagai "Menyusul" supaya urutan menunya sudah sesuai rancangan.
const ITEMS: Item[] = [
  { href: "/internal/pengaturan/tim", title: "Tim dan akses", description: "Akun internal, peran, dan akses developer ke PT atau produk.", superAdmin: true },
  { title: "SLA dan jam kerja", description: "Paket SLA, kalender kerja, hari libur.", superAdmin: true },
  { title: "Aturan otomatis", description: "Pengingat butuh info, tutup otomatis, balasan di luar jam kerja.", superAdmin: true },
  { title: "Label dan template balasan", description: "Label tiket dan template balasan dua bahasa.", superAdmin: true },
  { title: "Integrasi", description: "Telegram dan webhook Git.", superAdmin: true },
  { title: "Audit log", description: "Semua aksi penting, filter per pelaku dan PT.", superAdmin: true },
  { href: "/internal/pengaturan/profil", title: "Profil dan notifikasi", description: "Nama Anda. Bahasa, zona waktu, dan notifikasi menyusul." },
];

export default function PengaturanPage() {
  return (
    <PageBody className="max-w-3xl">
      <PageHeader title="Pengaturan" />
      <Suspense fallback={<Skeleton className="h-80" />}>
        <List />
      </Suspense>
    </PageBody>
  );
}

async function List() {
  const me = await getCurrentUser();
  const superAdmin = me.user.internalRole === "super_admin";
  const items = ITEMS.filter((i) => superAdmin || !i.superAdmin);
  return (
    <Card className="overflow-hidden">
      {items.map((i) => {
        const body = (
          <>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium">{i.title}</span>
              <span className="text-xs text-fg-2">{i.description}</span>
            </div>
            {i.href ? <ChevronRight className="size-4 text-fg-3" /> : <Badge variant="muted">Menyusul</Badge>}
          </>
        );
        const cls = "flex items-center gap-3 border-b border-line px-4 py-3 text-sm last:border-b-0";
        return i.href ? (
          <Link key={i.title} href={i.href} className={`${cls} hover:bg-hover`}>
            {body}
          </Link>
        ) : (
          <div key={i.title} className={`${cls} text-fg-3`}>
            {body}
          </div>
        );
      })}
    </Card>
  );
}
