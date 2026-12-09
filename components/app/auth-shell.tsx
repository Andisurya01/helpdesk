import { Card } from "@/components/ui/card";

/** Kerangka halaman sebelum masuk (masuk, tautan masuk, undangan): kartu kecil di tengah layar. */
export function AuthShell({ title, description, children }: { title: React.ReactNode; description?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-page p-4" data-density="comfortable">
      <Card className="flex w-full max-w-sm flex-col gap-6 p-6 shadow-md">
        <div className="flex flex-col items-center gap-3 text-center">
          {/* Logo pemilik: menyusul. */}
          <span className="grid size-10 place-items-center rounded-lg border border-dashed border-line-strong text-xs text-fg-3">
            logo
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="text-xl">{title}</h1>
            {description && <p className="text-sm text-fg-2">{description}</p>}
          </div>
        </div>
        {children}
      </Card>
    </main>
  );
}
