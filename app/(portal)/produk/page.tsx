import { Suspense } from "react";
import Link from "next/link";
import { Package } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ListRow } from "@/components/app/list-row";
import { Time, Tr } from "@/components/app/i18n";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import type { ChangelogProduct } from "@/lib/releases";

export const generateMetadata = pageTitle("Produk", "Products");

/** Produk yang bisa diakses pengguna, versi terpasang, dan pembaruan terakhir. */
export default function ProdukPortalPage() {
  return (
    <PageBody className="max-w-3xl">
      <PageHeader title={<Tr k="release.productsTitle" />} description={<Tr k="release.productsHint" />} />
      <Suspense fallback={<Skeleton className="h-40" />}>
        <List />
      </Suspense>
    </PageBody>
  );
}

async function List() {
  const [data, { d }] = await Promise.all([apiGet<{ items: ChangelogProduct[] }>("/changelog"), getI18n()]);
  const x = d.release;
  if (data.items.length === 0) return <EmptyState icon={<Package />} title={x.noProducts} />;
  return (
    <Card className="overflow-hidden">
      {data.items.map((p) => {
        const last = p.releases[0];
        return (
          <ListRow
            key={p.clientProductId}
            title={
              <Link href={`/produk/${p.clientProductId}`} className="hover:underline">
                {p.productName}
              </Link>
            }
            subtitle={
              last ? (
                <>
                  {x.deployedAt} <span className="font-mono">{last.version}</span> · <Time iso={last.deployedAt} />
                </>
              ) : (
                x.noChangelog
              )
            }
            meta={<span className="font-mono text-fg-2">{p.installedVersion ?? "—"}</span>}
          />
        );
      })}
    </Card>
  );
}
