import { Suspense } from "react";
import { LoginPanel } from "@/components/app/login-panel";
import { AuthShell } from "@/components/app/auth-shell";

export const metadata = { title: "Masuk" };

export default function MasukPage() {
  return (
    <AuthShell title="Masuk ke portal support" description="Laporkan masalah dan pantau perbaikan produk Anda.">
      {/* Pesan error dan tujuan (?next=) dibaca dari URL, jadi bagian ini dirender di browser. */}
      <Suspense fallback={<div className="h-control" />}>
        <LoginPanel />
      </Suspense>
    </AuthShell>
  );
}
