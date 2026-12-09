import { Suspense } from "react";
import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/app/page-header";
import { GuestI18n } from "@/components/app/guest-i18n";
import { Tr } from "@/components/app/i18n";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-page p-4">
      <Suspense fallback={null}>
        <GuestI18n>
          <EmptyState
            className="w-full max-w-md bg-surface"
            icon={<Compass />}
            title={<Tr k="auth.notFound" />}
            description={<Tr k="auth.notFoundText" />}
            action={
              <Button asChild>
                <Link href="/">
                  <Tr k="auth.backHome" />
                </Link>
              </Button>
            }
          />
        </GuestI18n>
      </Suspense>
    </div>
  );
}
