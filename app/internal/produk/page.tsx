import { Suspense } from "react";
import { Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ProductDialog } from "@/components/admin/product-dialog";
import { ListSkeleton } from "@/components/tickets/ticket-list";
import { requireSuperAdmin } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { PRODUCT_KIND_LABEL, type OrgSummary, type Product } from "@/lib/admin";
import { cn } from "@/lib/utils";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Produk", "Products");

export default function ProdukPage() {
  return (
    <PageBody>
      <Suspense fallback={<PageHeader title="Produk" />}>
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
      title="Produk"
      description="Produk sendiri bisa dipakai banyak PT; produk custom milik satu PT."
      actions={<ProductDialog orgs={orgs} />}
    />
  );
}

async function ProductList() {
  const [orgs, { items }] = await Promise.all([loadOrgs(), apiGet<{ items: Product[] }>("/admin/products")]);
  if (items.length === 0) {
    return <EmptyState icon={<Package />} title="Belum ada produk" description="Tambahkan produk, lalu pasang ke PT di halaman Klien." />;
  }
  return (
    <Card className="overflow-hidden">
      {items.map((p) => (
        <div
          key={p.id}
          className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2.5 text-sm last:border-b-0", p.archived && "text-fg-3")}
        >
          <div className="flex min-w-48 flex-1 flex-col">
            <span className="font-medium">{p.name}</span>
            <span className="font-mono text-xs text-fg-3">{p.slug}</span>
          </div>
          <Badge variant="outline">{PRODUCT_KIND_LABEL[p.kind]}</Badge>
          {p.ownerOrg && <span className="text-xs text-fg-2">milik {p.ownerOrg.code}</span>}
          <span className="w-24 text-right text-xs text-fg-2 tabular">{p.orgCount} PT</span>
          {p.archived && <Badge variant="muted">Diarsipkan</Badge>}
          <ProductDialog product={p} orgs={orgs} />
        </div>
      ))}
    </Card>
  );
}
