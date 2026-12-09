"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PUBLIC_API_URL } from "@/lib/api";
import { useI18n } from "@/components/app/i18n";

/**
 * Halaman tujuan tautan di email magic link. Token baru dipakai saat tombol ditekan (form POST ke API),
 * bukan saat halaman dibuka, supaya pemindai tautan di aplikasi email tidak menghabiskannya.
 */
export function LinkLogin() {
  const { d } = useI18n();
  const params = useSearchParams();
  const token = params.get("t");
  const next = params.get("next");

  if (!token) {
    return (
      <div className="flex flex-col gap-3 text-center text-sm">
        <p>{d.auth.linkIncomplete}</p>
        <Button asChild>
          <Link href="/masuk">{d.auth.toLogin}</Link>
        </Button>
      </div>
    );
  }
  return (
    <form method="post" action={`${PUBLIC_API_URL}/auth/magic/verify`} className="flex flex-col gap-3">
      <input type="hidden" name="t" value={token} />
      {next && <input type="hidden" name="next" value={next} />}
      <Button type="submit" variant="primary" className="w-full">
        <LogIn />
        {d.auth.continueLogin}
      </Button>
    </form>
  );
}
