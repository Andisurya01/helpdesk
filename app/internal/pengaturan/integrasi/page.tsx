import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Tr } from "@/components/app/i18n";
import { GitHubIntegrationCard } from "@/components/admin/github-integration";
import { requireSuperAdmin } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { pageTitle } from "@/lib/i18n/metadata";
import type { GitHubIntegration } from "@/lib/git";

export const generateMetadata = pageTitle("Integrasi", "Integrations");

export default function IntegrasiPage() {
  return (
    <PageBody className="max-w-3xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/pengaturan">
          <ArrowLeft />
          <Tr k="internal.settings" />
        </Link>
      </Button>
      <PageHeader title={<Tr k="git.title" />} description={<Tr k="git.description" />} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content />
      </Suspense>
    </PageBody>
  );
}

async function Content() {
  await requireSuperAdmin();
  const data = await apiGet<GitHubIntegration>("/admin/integrations/github");
  return <GitHubIntegrationCard data={data} />;
}
