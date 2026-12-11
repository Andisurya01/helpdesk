import { Suspense } from "react";
import Link from "next/link";
import { ListPlus, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ProductDialog } from "@/components/admin/product-dialog";
import { ListSkeleton } from "@/components/tickets/ticket-list";
import { requireSuperAdmin } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { Tr } from "@/components/app/i18n";
import type { OrgSummary, Product } from "@/lib/admin";
import { cn } from "@/lib/utils";
import { pageTitle } from "@/lib/i18n/metadata";
import { ListRow } from "@/components/app/list-row";

export const generateMetadata = pageTitle("Produk", "Products");

export default function ProdukPage() {
  return (
    <PageBody>
      <Suspense fallback={<PageHeader title={<Tr k="internal.products" />} />}>
        <Header />
      </Suspense>
      <Suspense fallback={<ListSkeleton />}>
        <ProductList />
      </Suspense>
    </PageBody>
  );
}

async function loadOrgs() {
  await requireSuperAdmin();
  return (await apiGet<{ items: OrgSummary[] }>("/admin/organizations")).items;
}

async function Header() {
  const orgs = await loadOrgs();
  return (
    <PageHeader
      title={<Tr k="internal.products" />}
      description={<Tr k="internal.productsDescription" />}
      actions={<ProductDialog orgs={orgs} />}
    />
  );
}

async function ProductList() {
  const [orgs, { items }, { d }] = await Promise.all([loadOrgs(), apiGet<{ items: Product[] }>("/admin/products"), getI18n()]);
  const x = d.internal;
  if (items.length === 0) {
    return <EmptyState icon={<Package />} title={x.noProducts} description={x.noProductsHint} />;
  }
  return (
    <Card className="overflow-hidden">
      {items.map((p) => (
        <ListRow
          key={p.id}
          className={cn(p.archived && "text-fg-3")}
          title={p.name}
          subtitle={<span className="font-mono text-fg-3">{p.slug}</span>}
          meta={
            <>
              <Badge variant="outline">{x.productKind[p.kind]}</Badge>
              {p.ownerOrg && <span className="text-fg-2">{x.ownedBy(p.ownerOrg.code)}</span>}
              <span className="text-fg-2 tabular sm:w-24 sm:text-right">{x.orgCount(p.orgCount)}</span>
              {p.archived && <Badge variant="muted">{x.archived}</Badge>}
            </>
          }
          action={
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" asChild>
                <Link href={`/internal/produk/${p.id}/field`} aria-label={`${d.fields.manage}: ${p.name}`}>
                  <ListPlus />
                  <span className="hidden sm:inline">{d.fields.manage}</span>
                </Link>
              </Button>
              <ProductDialog product={p} orgs={orgs} />
            </div>
          }
        />
      ))}
    </Card>
  );
}
