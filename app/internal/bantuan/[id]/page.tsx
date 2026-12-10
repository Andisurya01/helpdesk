import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Tr } from "@/components/app/i18n";
import { KBEditor } from "@/components/kb/kb-editor";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import type { KBDetail, KBList } from "@/lib/kb";

type Props = { params: Promise<{ id: string }> };

const load = async (id: string) => apiGet<KBDetail>(`/kb/articles/${encodeURIComponent(id)}`);

export async function generateMetadata({ params }: Props) {
  const a = await load((await params).id).catch(() => null);
  return { title: a?.title ?? "Bantuan" };
}

/** Editor satu artikel: ubah, pratinjau, terbit/tarik, hapus, terjemahan. */
export default function ArtikelPage(props: Props) {
  return (
    <PageBody className="max-w-5xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/bantuan">
          <ArrowLeft />
          <Tr k="kb.back" />
        </Link>
      </Button>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content {...props} />
      </Suspense>
    </PageBody>
  );
}

async function Content({ params }: Props) {
  const { id } = await params;
  const [a, list, { d, locale }] = await Promise.all([
    load(id),
    apiGet<KBList>("/kb/articles?only=products"),
    getI18n(),
  ]);
  return (
    <>
      <PageHeader title={a.title} description={`${a.productName ?? d.kb.general} · /${a.slug}`} />
      {/* Isian tidak di-reset saat router.refresh (mis. orang lain menyimpan): ketikan yang belum disimpan tetap ada. */}
      <KBEditor key={a.id} article={a} products={list.products} canGeneral={list.canGeneral} defaultLocale={locale} />
    </>
  );
}
