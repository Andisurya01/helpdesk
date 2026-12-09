import { Suspense } from "react";
import { AuthShell } from "@/components/app/auth-shell";
import { InvitationPanel } from "@/components/app/invitation-panel";

export const metadata = { title: "Undangan" };

export default function UndanganPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  return (
    <Suspense
      fallback={
        <AuthShell title="Memeriksa undangan…">
          <div className="h-control" />
        </AuthShell>
      }
    >
      <InvitationPanel searchParams={searchParams} />
    </Suspense>
  );
}
