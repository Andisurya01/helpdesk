import { Suspense } from "react";
import { AuthShell } from "@/components/app/auth-shell";
import { InvitationPanel } from "@/components/app/invitation-panel";
import { GuestI18n } from "@/components/app/guest-i18n";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Undangan", "Invitation");

export default function UndanganPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  return (
    <Suspense
      fallback={
        <AuthShell title="">
          <div className="h-control" />
        </AuthShell>
      }
    >
      <GuestI18n>
        <InvitationPanel searchParams={searchParams} />
      </GuestI18n>
    </Suspense>
  );
}
