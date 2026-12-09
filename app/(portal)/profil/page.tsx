import { Suspense } from "react";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { ProfileForm } from "@/components/account/profile-form";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Profil" };

export default function ProfilPage() {
  return (
    <PageBody className="max-w-2xl">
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
