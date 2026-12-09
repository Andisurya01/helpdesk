import { Suspense } from "react";
import { AuthShell } from "@/components/app/auth-shell";
import { LinkLogin } from "@/components/app/link-login";

export const metadata = { title: "Masuk lewat tautan" };

export default function TautanMasukPage() {
  return (
    <AuthShell title="Masuk lewat tautan" description="Tautan ini dikirim ke email Anda dan hanya bisa dipakai sekali.">
      <Suspense fallback={<div className="h-control" />}>
        <LinkLogin />
      </Suspense>
    </AuthShell>
  );
}
