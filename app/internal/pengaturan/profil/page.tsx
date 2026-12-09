import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { ProfileForm } from "@/components/account/profile-form";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Profil" };

export default function ProfilInternalPage() {
  return (
    <PageBody className="max-w-2xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/pengaturan">
          <ArrowLeft />
          Pengaturan
        </Link>
      </Button>
      <PageHeader title="Profil" />
      <Suspense fallback={<Skeleton className="h-72" />}>
        <Form />
      </Suspense>
    </PageBody>
  );
}

async function Form() {
  return <ProfileForm me={await getCurrentUser()} />;
}
