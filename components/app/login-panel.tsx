"use client";

import { useSearchParams } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Banner } from "@/components/ui/feedback";
import { DEV_LOGIN, PUBLIC_API_URL } from "@/lib/api";

// Kode dari helpdesk-api (internal/auth) → pesan untuk pengguna.
const ERRORS: Record<string, string> = {
  not_registered: "Email ini belum terdaftar. Hubungi admin perusahaan Anda.",
  email_unverified: "Email akun Google ini belum terverifikasi.",
  inactive: "Akun Anda sudah dinonaktifkan. Hubungi admin perusahaan Anda.",
  invite_expired: "Undangan Anda sudah kedaluwarsa. Minta admin mengirim undangan baru.",
  org_locked: "Akses perusahaan Anda sedang ditangguhkan. Hubungi Tim Support.",
  google_mismatch: "Email ini sudah terhubung dengan akun Google lain.",
  cancelled: "Proses masuk dibatalkan.",
  state: "Halaman masuk sudah kedaluwarsa. Silakan coba lagi.",
  expired: "Sesi Anda berakhir. Silakan masuk kembali.",
  google_not_configured: "Masuk dengan Google belum diatur di server.",
  failed: "Gagal masuk. Silakan coba lagi.",
};

/** Hanya path di aplikasi ini (bukan situs lain). API juga memeriksa ulang. */
function safeNext(v: string | null) {
  return v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/masuk") ? v : "";
}

export function LoginPanel() {
  const params = useSearchParams();
  const error = params.get("error");
  const next = safeNext(params.get("next"));
  const q = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <Banner variant="info" role="alert">
          <CircleAlert />
          <span>{ERRORS[error] ?? ERRORS.failed}</span>
        </Banner>
      )}

      <Button variant="primary" className="w-full" asChild>
        <a href={`${PUBLIC_API_URL}/auth/google/login${q}`}>
          <GoogleMark />
          Masuk dengan Google
        </a>
      </Button>

      {DEV_LOGIN && (
        <form method="get" action={`${PUBLIC_API_URL}/auth/dev/login`} className="flex flex-col gap-3 rounded-lg border border-dashed border-line-strong p-3">
          <p className="text-xs text-fg-3">Mode pengembangan: masuk tanpa Google sebagai user yang sudah terdaftar.</p>
          <Field label="Email" htmlFor="dev-email">
            <Input id="dev-email" name="email" type="email" required placeholder="nama@perusahaan.co.id" />
          </Field>
          {next && <input type="hidden" name="next" value={next} />}
          <Button type="submit" className="w-full">
            Masuk (dev)
          </Button>
        </form>
      )}
    </div>
  );
}

/** Logo "G" satu warna (mengikuti warna teks tombol) supaya tetap monokrom. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4" fill="currentColor">
      <path d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 3.7 14.55 2.75 12 2.75 6.9 2.75 2.75 6.9 2.75 12S6.9 21.25 12 21.25c5.34 0 8.88-3.75 8.88-9.04 0-.61-.07-1.07-.15-1.53Z" />
    </svg>
  );
}
