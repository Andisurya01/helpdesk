import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SERVER_API_URL, SESSION_COOKIE } from "@/lib/api";

/**
 * GET ke helpdesk-api dari server Next.js, membawa cookie sesi user.
 * Tidak di-cache: data tiket selalu segar. Panggil di dalam <Suspense>.
 * 401 → ke /masuk, 404 → halaman tidak ditemukan (termasuk tiket PT lain).
 */
export async function apiGet<T>(path: string): Promise<T> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/masuk");

  let res: Response;
  try {
    res = await fetch(`${SERVER_API_URL}${path}`, {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
      cache: "no-store",
    });
  } catch {
    throw new Error(`helpdesk-api tidak bisa dihubungi di ${SERVER_API_URL}`);
  }
  if (res.status === 401) redirect("/masuk?error=expired");
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`GET ${path} gagal: ${res.status}`);
  return (await res.json()) as T;
}
