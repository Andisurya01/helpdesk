import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/api";

// Pemeriksaan cepat: tanpa cookie sesi, langsung ke /masuk (dengan ?next= agar kembali ke halaman semula).
// Keabsahan sesi diperiksa di layout lewat API; proxy hanya melihat ada tidaknya cookie.
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const url = new URL("/masuk", request.url);
  const next = request.nextUrl.pathname + request.nextUrl.search;
  if (next !== "/") url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = {
  // Semua halaman kecuali /masuk, aset Next.js, dan file statis (yang punya titik, mis. favicon.ico).
  matcher: ["/((?!masuk|_next/|.*\\..*).*)"],
};
