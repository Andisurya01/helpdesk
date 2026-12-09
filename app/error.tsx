"use client";

import { RefreshCw, ServerCrash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/app/page-header";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-page p-4">
      <EmptyState
        className="w-full max-w-md bg-surface"
        icon={<ServerCrash />}
        title="Terjadi gangguan"
        description={
          <>
            Halaman ini gagal dimuat. Coba lagi sebentar lagi.
            {error.digest && <span className="mt-2 block font-mono text-xs text-fg-3">Kode: {error.digest}</span>}
          </>
        }
        action={
          <Button onClick={reset}>
            <RefreshCw />
            Coba lagi
          </Button>
        }
      />
    </div>
  );
}
