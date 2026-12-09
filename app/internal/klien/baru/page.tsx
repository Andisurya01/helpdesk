import { Suspense } from "react";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { OrgForm } from "@/components/admin/org-form";
import { requireSuperAdmin } from "@/lib/session";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Tambah PT", "Add company");

export default function TambahPTPage() {
  return (
    <PageBody className="max-w-3xl">
      <PageHeader title="Tambah PT" description="Setelah PT dibuat, pasang produknya lalu tambahkan pengguna." />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Guarded />
      </Suspense>
    </PageBody>
  );
}

async function Guarded() {
  await requireSuperAdmin();
  return <OrgForm />;
}
