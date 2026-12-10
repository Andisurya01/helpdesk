import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Tr } from "@/components/app/i18n";
import { AutoRulesForm, type AutoSettings } from "@/components/admin/auto-rules-form";
import { requireSuperAdmin } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Aturan otomatis", "Automatic rules");

export default function AturanPage() {
  return (
    <PageBody className="max-w-3xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/pengaturan">
          <ArrowLeft />
          <Tr k="internal.settings" />
        </Link>
      </Button>
      <PageHeader title={<Tr k="rules.title" />} description={<Tr k="rules.description" />} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content />
      </Suspense>
    </PageBody>
  );
}

async function Content() {
  await requireSuperAdmin();
  const data = await apiGet<AutoSettings>("/admin/settings/auto");
  return <AutoRulesForm settings={data} />;
}
