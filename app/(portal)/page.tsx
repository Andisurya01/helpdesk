import Link from "next/link";
import { Hourglass, Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/feedback";
import { Card, CardContent, CardHeader, CardTitle, ListRow } from "@/components/ui/card";
import { EmptyState, MetricCard, PageBody, PageHeader, Section } from "@/components/app/page-header";
import { PriorityIndicator, StatusBadge, TicketNo } from "@/components/app/ticket-bits";
import type { Priority, TicketStatus } from "@/lib/ticket-status";

export const metadata = { title: "Beranda" };

// Contoh data untuk melihat fondasi; diganti data API saat modul tiket dibangun.
const sample: { no: string; title: string; product: string; status: TicketStatus; priority: Priority }[] = [
  { no: "PTA-0012", title: "Tombol simpan error di menu transaksi", product: "Aplikasi Kasir", status: "ready_for_uat", priority: "high" },
  { no: "PTA-0011", title: "Tambah kolom NPWP di data pelanggan", product: "Aplikasi Kasir", status: "awaiting_approval", priority: "medium" },
  { no: "PTA-0010", title: "Laporan stok bulanan tidak lengkap", product: "Aplikasi Kasir", status: "in_progress", priority: "medium" },
  { no: "PTA-0009", title: "Data karyawan ganda setelah impor", product: "Aplikasi HR", status: "new", priority: "low" },
];

export default function BerandaPage() {
  return (
    <PageBody>
      <PageHeader
        title="Selamat pagi, Budi"
        description="Ringkasan laporan PT Andalan Abadi."
        actions={
          <Button variant="primary" asChild>
            <Link href="/tiket/baru">
              <Plus />
              Laporkan masalah
            </Link>
          </Button>
        }
      />

      <Banner variant="attention">
        <Hourglass />
        <span className="flex-1">2 tiket menunggu tindakan Anda.</span>
      </Banner>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Aktif" value="4" />
        <MetricCard label="Menunggu Anda" value="2" />
        <MetricCard label="Selesai bulan ini" value="9" />
        <MetricCard label="Kuota revisi" value="3/5" hint="Aplikasi Kasir · Desember" />
      </div>

      <Section title="Tiket terbaru">
        <Card>
          {sample.map((t) => (
            <ListRow key={t.no}>
              <TicketNo className="w-17 shrink-0">{t.no}</TicketNo>
              <span className="min-w-0 flex-1 truncate">{t.title}</span>
              <span className="hidden text-xs text-fg-3 md:inline">{t.product}</span>
              <PriorityIndicator priority={t.priority} />
              <StatusBadge status={t.status} audience="client" />
            </ListRow>
          ))}
        </Card>
      </Section>

      <Section title="Pengumuman">
        <EmptyState icon={<Ticket />} title="Tidak ada pengumuman" description="Info gangguan dan maintenance terjadwal akan muncul di sini." />
      </Section>

      <Card>
        <CardHeader>
          <CardTitle>Produk Anda</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-fg-2">Aplikasi Kasir, Website Profil, Aplikasi HR</CardContent>
      </Card>
    </PageBody>
  );
}
