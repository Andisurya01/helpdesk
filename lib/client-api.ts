import { PUBLIC_API_URL } from "@/lib/api";

/** Bahasa halaman (diisi I18nProvider) dikirim ke API supaya pesan error ikut bahasa ini, juga sebelum masuk. */
const lang = () => (document.documentElement.lang === "en" ? "en" : "id");

export type SendResult<T = unknown> =
  | { ok: true; data: T | null }
  | { ok: false; status: number; message: string; fields: Record<string, string> };

/**
 * Kirim perubahan ke helpdesk-api langsung dari browser (cookie sesi ikut lewat credentials).
 * Error validasi (422) dikembalikan per kolom supaya bisa ditampilkan di bawah isian.
 */
export async function apiSend<T = unknown>(path: string, body: unknown, method = "POST"): Promise<SendResult<T>> {
  let res: Response;
  try {
    // FormData (ada lampiran): browser mengisi Content-Type multipart beserta boundary-nya sendiri.
    const form = body instanceof FormData;
    res = await fetch(`${PUBLIC_API_URL}${path}`, {
      method,
      credentials: "include",
      headers: form ? { "Accept-Language": lang() } : { "Content-Type": "application/json", "Accept-Language": lang() },
      body: form ? body : JSON.stringify(body ?? {}),
    });
  } catch {
    return { ok: false, status: 0, message: lang() === "en" ? "Can't reach the server. Check your connection." : "Tidak bisa terhubung ke server. Periksa koneksi Anda.", fields: {} };
  }
  if (res.status === 401) {
    // Muat ulang penuh supaya data sesi lama di memori browser ikut hilang.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/masuk?error=expired");
    return { ok: false, status: 401, message: "Sesi berakhir", fields: {} };
  }
  const text = await res.text();
  const json = text ? safeJson(text) : null;
  if (res.ok) return { ok: true, data: (json as T) ?? null };
  const err = (json as { error?: { message?: string; fields?: Record<string, string> } } | null)?.error;
  return {
    ok: false,
    status: res.status,
    message: err?.message ?? (lang() === "en" ? `Request failed (${res.status})` : `Permintaan gagal (${res.status})`),
    fields: err?.fields ?? {},
  };
}

/** File hasil coretan di browser (lihat components/tickets/annotate.tsx); ditandai ke API lewat kolom "annotated". */
const annotatedFiles = new WeakSet<File>();
export const markAnnotated = (file: File) => annotatedFiles.add(file);
export const isAnnotated = (file: File) => annotatedFiles.has(file);

/** Data + lampiran → multipart (kolom "data" berisi JSON, "files" berisi file). Tanpa lampiran tetap JSON biasa. */
export function withFiles(data: unknown, files: File[]): unknown {
  if (files.length === 0) return data;
  const f = new FormData();
  f.set("data", JSON.stringify(data));
  files.forEach((file, i) => {
    f.append("files", file, file.name);
    if (annotatedFiles.has(file)) f.append("annotated", String(i));
  });
  return f;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
