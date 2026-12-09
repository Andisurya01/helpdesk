import { Suspense } from "react";
import { AuthShell } from "@/components/app/auth-shell";
import { LinkLogin } from "@/components/app/link-login";
import { GuestI18n } from "@/components/app/guest-i18n";
import { Tr } from "@/components/app/i18n";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Masuk lewat tautan", "Sign in with a link");

export default function TautanMasukPage() {
  return (
    <Suspense fallback={<AuthShell title=""><div className="h-control" /></AuthShell>}>
      <GuestI18n>
        <AuthShell title={<Tr k="auth.linkTitle" />} description={<Tr k="auth.linkDescription" />}>
          <LinkLogin />
        </AuthShell>
      </GuestI18n>
    </Suspense>
  );
}
