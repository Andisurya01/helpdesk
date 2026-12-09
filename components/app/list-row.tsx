import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Baris daftar di dalam Card (tim, pengguna, akses, produk).
 * Layar lebar: semua dalam satu baris. HP: judul dan subjudul di atas, keterangan
 * (lencana, jumlah, waktu) di baris kedua, tombol aksi tetap di kanan atas.
 * Kolom keterangan dengan lebar tetap sebaiknya memakai `sm:w-… sm:text-right`.
 */
export function ListRow({
  lead,
  title,
  subtitle,
  meta,
  action,
  footer,
  className,
}: {
  lead?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  action?: React.ReactNode;
  /** Baris tambahan di bawah, sejajar dengan judul (mis. daftar akses developer). */
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2 border-b border-line px-3 py-2.5 text-sm last:border-b-0", className)}>
      <div className="flex items-start gap-3 sm:items-center">
        {lead}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium">{title}</span>
            {subtitle && <span className="truncate text-xs text-fg-2">{subtitle}</span>}
          </div>
          {meta && <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:flex-nowrap">{meta}</div>}
        </div>
        {action && <div className="-my-1 shrink-0">{action}</div>}
      </div>
      {footer && <div className={cn(lead ? "pl-11" : undefined)}>{footer}</div>}
    </div>
  );
}
