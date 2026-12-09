import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Package, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, MetricCard, PageBody, Section } from "@/components/app/page-header";
import { ClientProductDialog, UserDialog } from "@/components/admin/org-dialogs";
import { OrgForm } from "@/components/admin/org-form";
import { GrantAccessDialog, RevokeAccessButton } from "@/components/admin/team-dialogs";
import { requireSuperAdmin } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { CLIENT_ROLE_LABEL, ORG_STATUS_LABEL, PRODUCT_KIND_LABEL, USER_STATUS_LABEL, type OrgDetail } from "@/lib/admin";
import { Time } from "@/components/app/i18n";
import { cn } from "@/lib/utils";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Detail PT", "Company details");

type Props = { params: Promise<{ id: string }> };

export default function DetailPTPage({ params }: Props) {
  return (
    <PageBody>
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/klien">
          <ArrowLeft />
          Klien
        </Link>
      </Button>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Detail params={params} />
      </Suspense>
    </PageBody>
  );
}

async function Detail({ params }: Props) {
  await requireSuperAdmin();
  const { id } = await params;
  const org = await apiGet<OrgDetail>(`/admin/organizations/${encodeURIComponent(id)}`);
  const productName = new Map(org.clientProducts.map((p) => [p.id, p.productName]));

  return (
    <>
      <div className="flex flex-col gap-2">
        <span className="font-mono text-xs tabular text-fg-2">{org.code}</span>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl">{org.name}</h1>
          <Badge variant={org.status === "active" ? "subtle" : org.status === "locked" ? "solid" : "muted"}>{ORG_STATUS_LABEL[org.status]}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <MetricCard label="Produk aktif" value={org.productCount} mono />
        <MetricCard label="Akun terpakai" value={org.maxUsers ? `${org.userCount}/${org.maxUsers}` : org.userCount} mono />
        <MetricCard label="Tiket aktif" value={org.openTickets} mono />
      </div>

      <Tabs defaultValue="produk" className="flex flex-col gap-4">
        <TabsList>
          <TabsTrigger value="produk">Produk</TabsTrigger>
          <TabsTrigger value="pengguna">Pengguna</TabsTrigger>
          <TabsTrigger value="akses">Akses developer</TabsTrigger>
          <TabsTrigger value="profil">Profil PT</TabsTrigger>
        </TabsList>

        <TabsContent value="produk">
          <Section
            title="Produk terpasang"
            description="Kontrak dan paket SLA per produk menyusul di fase 2."
            actions={<ClientProductDialog orgId={org.id} available={org.availableProducts} />}
          >
            {org.clientProducts.length === 0 ? (
              <EmptyState
                icon={<Package />}
                title="Belum ada produk"
                description={
                  org.availableProducts.length
                    ? "Pasang produk supaya klien bisa melapor."
                    : "Belum ada produk yang bisa dipasang. Buat produknya dulu di menu Produk."
                }
              />
            ) : (
              <Card className="overflow-hidden">
                {org.clientProducts.map((cp) => (
                  <div key={cp.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2.5 text-sm last:border-b-0", cp.status === "inactive" && "text-fg-3")}>
                    <span className="min-w-40 flex-1 font-medium">{cp.productName}</span>
                    <span className="text-xs text-fg-3">{PRODUCT_KIND_LABEL[cp.productKind]}</span>
                    {cp.installedVersion && <span className="font-mono text-xs text-fg-2">v{cp.installedVersion}</span>}
                    {cp.productionUrl && (
                      <a href={cp.productionUrl} target="_blank" rel="noreferrer" className="max-w-60 truncate text-xs text-fg-2 underline underline-offset-2">
                        {cp.productionUrl.replace(/^https?:\/\//, "")}
                      </a>
                    )}
                    <span className="text-xs text-fg-2 tabular">{cp.openTickets} tiket aktif</span>
                    {cp.status === "inactive" && <Badge variant="muted">Nonaktif</Badge>}
                    <ClientProductDialog orgId={org.id} cp={cp} />
                  </div>
                ))}
              </Card>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="pengguna">
          <Section
            title="Pengguna"
            description="Admin Klien maksimal 2. Admin melihat semua produk; Anggota dan Pemantau hanya produk yang dipilih."
            actions={<UserDialog orgId={org.id} products={org.clientProducts} />}
          >
            {org.users.length === 0 ? (
              <EmptyState icon={<Users />} title="Belum ada pengguna" description="Tambahkan Admin Klien pertama untuk PT ini." />
            ) : (
              <Card className="overflow-hidden">
                {org.users.map((u) => (
                  <div key={u.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2.5 text-sm last:border-b-0", u.status === "inactive" && "text-fg-3")}>
                    <Avatar name={u.name} />
                    <div className="flex min-w-48 flex-1 flex-col">
                      <span className="font-medium">{u.name}</span>
                      <span className="text-xs text-fg-2">{u.email}</span>
                    </div>
                    <Badge variant={u.role === "admin" ? "outline" : "subtle"}>{CLIENT_ROLE_LABEL[u.role]}</Badge>
                    <span className="hidden max-w-56 truncate text-xs text-fg-2 md:inline">
                      {u.role === "admin" ? "Semua produk" : u.productIds.map((p) => productName.get(p)).filter(Boolean).join(", ") || "Belum ada akses produk"}
                    </span>
                    <span className="w-36 text-right text-xs text-fg-3">
                      {u.status === "active" && u.lastLoginAt ? <>Masuk <Time iso={u.lastLoginAt} /></> : USER_STATUS_LABEL[u.status]}
                    </span>
                    <UserDialog orgId={org.id} user={u} products={org.clientProducts} />
                  </div>
                ))}
              </Card>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="akses">
          <Section
            title="Akses developer"
            description="Super Admin melihat semua PT. Developer hanya melihat tiket di cakupan yang diberikan di sini."
            actions={<GrantAccessDialog orgId={org.id} developers={org.developers} products={org.clientProducts} />}
          >
            {org.developerAccess.length === 0 ? (
              <EmptyState
                icon={<KeyRound />}
                title="Belum ada developer"
                description={
                  org.developers.length
                    ? "Tiket PT ini saat ini hanya terlihat oleh Super Admin."
                    : "Belum ada akun developer. Tambahkan dulu di Pengaturan → Tim dan akses."
                }
              />
            ) : (
              <Card className="overflow-hidden">
                {org.developerAccess.map((g) => (
                  <div key={g.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2.5 text-sm last:border-b-0">
                    <Avatar name={g.userName} />
                    <div className="flex min-w-48 flex-1 flex-col">
                      <span className="font-medium">{g.userName}</span>
                      <span className="text-xs text-fg-2">{g.userEmail}</span>
                    </div>
                    <Badge variant={g.scope === "organization" ? "outline" : "subtle"}>
                      {g.scope === "organization" ? "Seluruh PT" : g.productName}
                    </Badge>
                    <span className="w-36 text-right text-xs text-fg-3">Sejak <Time iso={g.grantedAt} /></span>
                    <RevokeAccessButton grant={g} />
                  </div>
                ))}
              </Card>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="profil">
          <OrgForm org={org} />
        </TabsContent>
      </Tabs>
    </>
  );
}
