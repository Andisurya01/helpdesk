import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/app/page-header";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-page p-4">
      <EmptyState
        className="w-full max-w-md bg-surface"
        icon={<Compass />}
        title="Halaman tidak ditemukan"
        description="Alamatnya salah, atau halaman ini belum dibuat."
        action={
          <Button asChild>
            <Link href="/">Kembali ke beranda</Link>
          </Button>
        }
      />
    </div>
  );
}
