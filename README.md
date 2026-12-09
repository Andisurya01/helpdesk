# helpdesk-web

Frontend helpdesk: portal klien dan panel internal dalam satu aplikasi Next.js 16 (App Router, Tailwind 4, komponen gaya shadcn di atas Radix).
Dokumen desain ada di repo `helpdesk-api/docs` (TAMPILAN.md, LAYAR-PORTAL.md, LAYAR-INTERNAL.md).

## Menjalankan

```powershell
pnpm install
Copy-Item .env.example .env.local
pnpm dev
```

Buka http://localhost:3005 (portal klien) dan http://localhost:3005/internal (panel internal).
Semua komponen bisa dilihat di http://localhost:3005/internal/dev/komponen.

Cek sebelum commit: `pnpm lint`, `pnpm typecheck`, `pnpm build`.

## Struktur

```
app/globals.css         token desain (warna, ukuran, radius, bayangan) + mode gelap + kepadatan
app/(portal)/           halaman portal klien (alamat /, /tiket, ...)
app/internal/           halaman panel internal (alamat /internal/...)
components/ui/          komponen dasar: Button, Input, Field, Checkbox, Badge, Card, Dialog, Tabs, ...
components/app/         komposit aplikasi: AppShell, PageHeader, StatusBadge, PriorityIndicator, ...
lib/ticket-status.ts    status tiket dan label klien/internal
lib/nav.ts              menu sidebar per peran
lib/demo-session.ts     SEMENTARA: sesi palsu sampai login tersedia
```

## Aturan tampilan

1. Halaman hanya merangkai komponen. Tidak ada warna hex, `rounded-[..]`, atau `text-[..]` di `app/`.
2. Palet bawaan Tailwind dikosongkan. Yang tersedia hanya token: `bg-page`, `bg-surface`, `bg-sunken`, `bg-subtle`, `text-fg`, `text-fg-2`, `text-fg-3`, `border-line`, `border-line-strong`, `bg-primary`/`text-on-primary`, `shadow-xs/md/lg`, `rounded-sm/md/lg`, `h-control`, `h-row`.
3. Ketebalan huruf hanya `font-normal` (400) dan `font-medium` (500).
4. Kepadatan mengikuti `data-density`: portal `comfortable`, internal `compact`. Varian `collapsed:` berlaku di dalam sidebar yang diciutkan.
5. Komponen baru wajib ditambahkan ke halaman `/internal/dev/komponen`.
