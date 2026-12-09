import { Suspense } from "react";
import { LoginPanel } from "@/components/app/login-panel";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Masuk" };

export default function MasukPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-page p-4" data-density="comfortable">
      <Card className="flex w-full max-w-sm flex-col gap-6 p-6 shadow-md">
        <div className="flex flex-col items-center gap-3 text-center">
          {/* Logo pemilik: menyusul. */}
          <span className="grid size-10 place-items-center rounded-lg border border-dashed border-line-strong text-xs text-fg-3">
            logo
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="text-xl">Masuk ke portal support</h1>
            <p className="text-sm text-fg-2">Laporkan masalah dan pantau perbaikan produk Anda.</p>
          </div>
        </div>
        {/* Pesan error dan tujuan (?next=) dibaca dari URL, jadi bagian ini dirender di browser. */}
        <Suspense fallback={<div className="h-control" />}>
          <LoginPanel />
        </Suspense>
      </Card>
    </main>
  );
}
