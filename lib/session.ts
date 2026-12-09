import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { SERVER_API_URL, SESSION_COOKIE, type Me } from "@/lib/api";

/**
 * User yang sedang login, dibaca dari helpdesk-api (/auth/me) dengan cookie sesi.
 * Sumber kebenaran tetap API: setiap endpoint di sana memeriksa sesi sendiri; ini hanya untuk tampilan.
 *
 * Hanya di-cache selama satu permintaan (React cache), supaya perubahan bahasa, zona waktu, atau peran
 * langsung terlihat di muatan berikutnya. Panggil di dalam <Suspense>, karena membaca cookie tidak bisa dirender saat build.
 */
export const getCurrentUser = cache(async (): Promise<Me> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/masuk");

  let res: Response;
  try {
    res = await fetch(`${SERVER_API_URL}/auth/me`, {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
      cache: "no-store",
    });
  } catch {
    throw new Error(`helpdesk-api tidak bisa dihubungi di ${SERVER_API_URL}`);
  }
  if (res.status === 401) redirect("/masuk?error=expired");
  if (!res.ok) throw new Error(`/auth/me gagal: ${res.status}`);
  return (await res.json()) as Me;
});

/** Halaman data induk khusus Super Admin. Selain itu dialihkan ke Inbox (API tetap menolak dengan 403). */
export async function requireSuperAdmin(): Promise<Me> {
  const me = await getCurrentUser();
  if (me.user.internalRole !== "super_admin") redirect("/internal");
  return me;
}
