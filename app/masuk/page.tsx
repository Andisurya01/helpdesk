import { Suspense } from "react";
import { LoginPanel } from "@/components/app/login-panel";
import { AuthShell } from "@/components/app/auth-shell";
import { GuestI18n } from "@/components/app/guest-i18n";
import { Tr } from "@/components/app/i18n";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Masuk", "Sign in");

export default function MasukPage() {
  return (
    // Bahasa dibaca dari cookie dan pesan error/tujuan (?next=) dari URL, jadi halaman ini dirender saat diminta.
    <Suspense fallback={<AuthShell title=""><div className="h-control" /></AuthShell>}>
      <GuestI18n>
        <AuthShell title={<Tr k="auth.loginTitle" />} description={<Tr k="auth.loginDescription" />}>
          <LoginPanel />
        </AuthShell>
      </GuestI18n>
    </Suspense>
  );
}
