import Link from "next/link";
import { LogIn } from "lucide-react";
import { AuthShell } from "@/components/app/auth-shell";
import { GoogleButton } from "@/components/app/login-panel";
import { Button } from "@/components/ui/button";
import { PUBLIC_API_URL, SERVER_API_URL } from "@/lib/api";
import { getGuestI18n } from "@/lib/i18n/server";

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

/**
 * Halaman tujuan email undangan. Membuka halaman hanya membaca undangan; masuk terjadi saat tombol ditekan:
 * lewat Google (email harus sama), atau langsung lewat undangan ini (tautan di email sudah membuktikan pemilik email).
 */
export async function InvitationPanel({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const token = (await searchParams).t ?? "";
  const [inv, { d }] = await Promise.all([loadInvitation(token), getGuestI18n()]);
  const closed = {
    accepted: { title: d.auth.inviteAccepted, text: d.auth.inviteAcceptedText },
    expired: { title: d.auth.inviteExpired, text: d.auth.inviteExpiredText },
    revoked: { title: d.auth.inviteRevoked, text: d.auth.inviteRevokedText },
  };

  if (!inv || inv.state !== "valid") {
    const c = inv && inv.state !== "valid" ? closed[inv.state] : { title: d.auth.inviteMissing, text: d.auth.inviteMissingText };
    return (
      <AuthShell title={c.title} description={c.text}>
        <Button asChild>
          <Link href="/masuk">{d.auth.toLogin}</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={d.auth.hello(inv.name)}
      description={
        <>
          {d.auth.invitedTo(inv.organization)} <span className="font-medium text-fg">{inv.email}</span>.
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <form method="post" action={`${PUBLIC_API_URL}/auth/invitation/accept`}>
          <input type="hidden" name="t" value={token} />
          <Button type="submit" variant="primary" className="w-full">
            <LogIn />
            {d.auth.acceptInvite}
          </Button>
        </form>
        <GoogleButton variant="secondary" />
        <p className="text-center text-xs text-fg-3">{d.auth.googleHint(inv.email)}</p>
      </div>
    </AuthShell>
  );
}
