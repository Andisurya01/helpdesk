import Link from "next/link";
import { LogIn } from "lucide-react";
import { AuthShell } from "@/components/app/auth-shell";
import { GoogleButton } from "@/components/app/login-panel";
import { Button } from "@/components/ui/button";
import { PUBLIC_API_URL, SERVER_API_URL } from "@/lib/api";

type Invitation = {
  email: string;
  name: string;
  organization: string;
  state: "valid" | "expired" | "accepted" | "revoked";
};

async function loadInvitation(token: string): Promise<Invitation | null> {
  if (!token) return null;
  try {
    const res = await fetch(`${SERVER_API_URL}/auth/invitation?t=${encodeURIComponent(token)}`, { cache: "no-store" });
    return res.ok ? ((await res.json()) as Invitation) : null;
  } catch {
    throw new Error(`helpdesk-api tidak bisa dihubungi di ${SERVER_API_URL}`);
  }
}

const CLOSED: Record<Exclude<Invitation["state"], "valid">, { title: string; text: string }> = {
  accepted: { title: "Undangan sudah dipakai", text: "Akun Anda sudah aktif. Silakan masuk seperti biasa." },
  expired: { title: "Undangan kedaluwarsa", text: "Minta admin perusahaan Anda mengirim undangan baru." },
  revoked: { title: "Undangan tidak berlaku", text: "Undangan ini sudah diganti atau dibatalkan. Cek email undangan terbaru, atau hubungi admin Anda." },
};

/**
 * Halaman tujuan email undangan. Membuka halaman hanya membaca undangan; masuk terjadi saat tombol ditekan:
 * lewat Google (email harus sama), atau langsung lewat undangan ini (tautan di email sudah membuktikan pemilik email).
 */
export async function InvitationPanel({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const token = (await searchParams).t ?? "";
  const inv = await loadInvitation(token);

  if (!inv || inv.state !== "valid") {
    const c = inv && inv.state !== "valid" ? CLOSED[inv.state] : { title: "Undangan tidak ditemukan", text: "Tautan tidak lengkap atau salah. Buka lagi dari email undangan Anda." };
    return (
      <AuthShell title={c.title} description={c.text}>
        <Button asChild>
          <Link href="/masuk">Ke halaman masuk</Link>
        </Button>
      </AuthShell>
    );
  }

  const where = inv.organization ? `portal support ${inv.organization}` : "tim internal";
  return (
    <AuthShell
      title={`Halo, ${inv.name}`}
      description={
        <>
          Anda diundang ke {where} sebagai <span className="font-medium text-fg">{inv.email}</span>.
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <form method="post" action={`${PUBLIC_API_URL}/auth/invitation/accept`}>
          <input type="hidden" name="t" value={token} />
          <Button type="submit" variant="primary" className="w-full">
            <LogIn />
            Terima undangan dan masuk
          </Button>
        </form>
        <GoogleButton variant="secondary" />
        <p className="text-center text-xs text-fg-3">Dengan Google, pakai akun Google yang emailnya {inv.email}. Setelah ini, Anda bisa masuk dengan cara yang sama.</p>
      </div>
    </AuthShell>
  );
}
