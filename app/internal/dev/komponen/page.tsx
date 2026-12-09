"use client";

// Pratinjau semua komponen (TAMPILAN.md aturan 4). Nanti hanya untuk Super Admin.
// Setiap komponen baru wajib ditambahkan di sini supaya perubahan token langsung terlihat.

import * as React from "react";
import { Bell, Ellipsis, Info, Lock, Paperclip, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/field";
import { Checkbox, Switch } from "@/components/ui/checkbox";
import { Badge, Kbd } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, ListRow } from "@/components/ui/card";
import { Banner, Skeleton } from "@/components/ui/feedback";
import { Segmented, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
} from "@/components/ui/overlay";
import { EmptyState, MetricCard, PageBody, PageHeader, Section } from "@/components/app/page-header";
import { PriorityIndicator, StatusBadge, TicketNo } from "@/components/app/ticket-bits";
import { PRIORITIES, TICKET_STATUSES } from "@/lib/ticket-status";

export default function KomponenPage() {
  const [density, setDensity] = React.useState<"compact" | "comfortable">("compact");
  const [range, setRange] = React.useState("30");

  return (
    <div data-density={density}>
      <PageBody>
        <PageHeader
          title="Komponen"
          description="Semua komponen dasar dengan token saat ini. Ganti tema di topbar dan kepadatan di sini."
          actions={
            <Segmented
              aria-label="Kepadatan"
              value={density}
              onValueChange={setDensity}
              options={[
                { value: "compact", label: "Compact (internal)" },
                { value: "comfortable", label: "Comfortable (portal)" },
              ]}
            />
          }
        />

        <Section title="Tombol">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary">
              <Plus />
              Laporkan masalah
            </Button>
            <Button>Batal</Button>
            <Button variant="ghost">Lewati</Button>
            <Button variant="destructive">
              <Trash2 />
              Hapus
            </Button>
            <Button size="sm">Kecil</Button>
            <Button size="icon" aria-label="Lainnya">
              <Ellipsis />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Lampiran">
              <Paperclip />
            </Button>
            <Button disabled>Nonaktif</Button>
            <Button variant="link">Tautan</Button>
          </div>
        </Section>

        <Section title="Form">
          <Card>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <Field label="Judul" htmlFor="f-judul" help="Ringkas, maksimal 200 karakter.">
                <Input id="f-judul" placeholder="Contoh: Tombol simpan error" />
              </Field>
              <Field label="Produk" htmlFor="f-produk">
                <NativeSelect id="f-produk" defaultValue="kasir">
                  <option value="kasir">Aplikasi Kasir</option>
                  <option value="hr">Aplikasi HR</option>
                </NativeSelect>
              </Field>
              <Field label="Halaman" htmlFor="f-url" error="Alamat harus diawali https://" >
                <Input id="f-url" defaultValue="kasir.andalan" aria-invalid aria-describedby="f-url-error" />
              </Field>
              <Field label="Cari" htmlFor="f-cari" optional>
                <Input id="f-cari" placeholder="Nomor atau judul tiket" disabled />
              </Field>
              <Field label="Deskripsi" htmlFor="f-desk" className="md:col-span-2">
                <Textarea id="f-desk" placeholder="Apa yang terjadi?" />
              </Field>
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                  <Checkbox id="c1" defaultChecked />
                  <Label htmlFor="c1" className="font-normal">Potong kuota</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch id="s1" defaultChecked />
                  <Label htmlFor="s1" className="font-normal">Email saat ada balasan</Label>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button>Batal</Button>
              <Button variant="primary">Simpan</Button>
            </CardFooter>
          </Card>
        </Section>

        <Section title="Status tiket" description="Klien melihat label gabungan; internal melihat status apa adanya.">
          <Card>
            <ListRow className="text-xs text-fg-3">
              <span className="w-32">Status</span>
              <span className="w-56">Klien</span>
              <span>Internal</span>
            </ListRow>
            {TICKET_STATUSES.map((s) => (
              <ListRow key={s}>
                <span className="w-32 font-mono text-xs text-fg-3">{s}</span>
                <span className="w-56">
                  <StatusBadge status={s} audience="client" />
                </span>
                <StatusBadge status={s} audience="internal" />
              </ListRow>
            ))}
          </Card>
        </Section>

        <Section title="Prioritas, badge, avatar">
          <div className="flex flex-wrap items-center gap-4">
            {PRIORITIES.map((p) => (
              <PriorityIndicator key={p} priority={p} showLabel />
            ))}
            <Badge variant="solid">Solid</Badge>
            <Badge variant="outline">Outline</Badge>
            <Badge>Subtle</Badge>
            <Badge variant="muted">Muted</Badge>
            <TicketNo>PTA-0012</TicketNo>
            <Kbd>Ctrl K</Kbd>
            <Avatar name="Budi Santoso" />
            <Avatar support />
            <Avatar name="Andi Surya" size="lg" />
          </div>
        </Section>

        <Section title="Kartu, metrik, banner">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard label="Tiket masuk" value="42" hint="+8 dari bulan lalu" />
            <MetricCard label="Respons pertama" value="1j 12m" mono hint="rata-rata jam kerja" />
            <MetricCard label="Kepatuhan SLA" value="94%" />
            <MetricCard label="Kuota revisi" value="3/5" />
          </div>
          <Banner variant="attention">
            <Bell />
            <span className="flex-1">Tim butuh info tambahan dari Anda.</span>
            <Button size="sm" variant="ghost" className="text-on-primary hover:bg-transparent hover:text-on-primary">Jawab</Button>
          </Banner>
          <Banner variant="quiet">
            <Info />
            Menunggu konfirmasi klien sejak 13.40.
          </Banner>
          <Banner>
            <Lock />
            Catatan internal tidak terlihat oleh klien.
          </Banner>
        </Section>

        <Section title="Tab, segmen, menu, dialog, tooltip">
          <Tabs defaultValue="produk">
            <TabsList>
              <TabsTrigger value="produk">Produk dan kontrak</TabsTrigger>
              <TabsTrigger value="pengguna">Pengguna</TabsTrigger>
              <TabsTrigger value="aktivitas">Aktivitas</TabsTrigger>
            </TabsList>
            <TabsContent value="produk" className="flex flex-wrap items-center gap-3">
              <Segmented
                aria-label="Rentang"
                value={range}
                onValueChange={setRange}
                options={[
                  { value: "7", label: "7 hari" },
                  { value: "30", label: "30 hari" },
                  { value: "bulan", label: "Bulan ini" },
                ]}
              />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button>
                    <Ellipsis />
                    Menu
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem>
                    <Pencil />
                    Ubah
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Search />
                    Lihat sebagai klien
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <Trash2 />
                    Nonaktifkan
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="primary">Buka dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogBody>
                    <DialogTitle>Selesaikan issue?</DialogTitle>
                    <DialogDescription>3 tiket dari 2 PT pindah ke Siap UAT dan pelapornya dikabari.</DialogDescription>
                    <Textarea defaultValue="Masalah ini sudah kami perbaiki. Mohon dicek kembali." />
                  </DialogBody>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button>Batal</Button>
                    </DialogClose>
                    <Button variant="primary">Selesaikan</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Tooltip content="Tooltip di atas" side="top">
                <Button variant="ghost">Arahkan ke sini</Button>
              </Tooltip>
            </TabsContent>
            <TabsContent value="pengguna">Isi tab Pengguna.</TabsContent>
            <TabsContent value="aktivitas">Isi tab Aktivitas.</TabsContent>
          </Tabs>
        </Section>

        <Section title="Kosong dan memuat">
          <div className="grid gap-3 md:grid-cols-2">
            <EmptyState icon={<Search />} title="Tidak ada tiket" description="Coba ubah filter atau kata kunci." action={<Button size="sm">Hapus filter</Button>} />
            <Card>
              <CardHeader>
                <CardTitle>Memuat</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
            </Card>
          </div>
        </Section>
      </PageBody>
    </div>
  );
}
