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
import type { OrgDetail } from "@/lib/admin";
import { Time, Tr } from "@/components/app/i18n";
import { getI18n } from "@/lib/i18n/server";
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
          <Tr k="internal.clients" />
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
  const [org, { d }] = await Promise.all([apiGet<OrgDetail>(`/admin/organizations/${encodeURIComponent(id)}`), getI18n()]);
  const x = d.internal;
  const productName = new Map(org.clientProducts.map((p) => [p.id, p.productName]));

  return (
    <>
      <div className="flex flex-col gap-2">
        <span className="font-mono text-xs tabular text-fg-2">{org.code}</span>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl">{org.name}</h1>
          <Badge variant={org.status === "active" ? "subtle" : org.status === "locked" ? "solid" : "muted"}>{x.orgStatus[org.status]}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <MetricCard label={x.activeProducts} value={org.productCount} mono />
        <MetricCard label={x.accountsUsed} value={org.maxUsers ? `${org.userCount}/${org.maxUsers}` : org.userCount} mono />
        <MetricCard label={x.open} value={org.openTickets} mono />
      </div>

      <Tabs defaultValue="produk" className="flex flex-col gap-4">
        <TabsList>
          <TabsTrigger value="produk">{x.tabProducts}</TabsTrigger>
          <TabsTrigger value="pengguna">{x.tabUsers}</TabsTrigger>
          <TabsTrigger value="akses">{x.tabAccess}</TabsTrigger>
          <TabsTrigger value="profil">{x.tabProfile}</TabsTrigger>
        </TabsList>

        <TabsContent value="produk">
          <Section
            title={x.installedProducts}
            description={x.installedProductsHint}
            actions={<ClientProductDialog orgId={org.id} available={org.availableProducts} />}
          >
            {org.clientProducts.length === 0 ? (
              <EmptyState
                icon={<Package />}
                title={x.noProducts}
                description={org.availableProducts.length ? x.installHint : x.noProductsToInstall}
              />
            ) : (
              <Card className="overflow-hidden">
                {org.clientProducts.map((cp) => (
                  <div key={cp.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2.5 text-sm last:border-b-0", cp.status === "inactive" && "text-fg-3")}>
                    <span className="min-w-40 flex-1 font-medium">{cp.productName}</span>
                    <span className="text-xs text-fg-3">{x.productKind[cp.productKind]}</span>
                    {cp.installedVersion && <span className="font-mono text-xs text-fg-2">v{cp.installedVersion}</span>}
                    {cp.productionUrl && (
                      <a href={cp.productionUrl} target="_blank" rel="noreferrer" className="max-w-60 truncate text-xs text-fg-2 underline underline-offset-2">
                        {cp.productionUrl.replace(/^https?:\/\//, "")}
                      </a>
                    )}
                    <span className="text-xs text-fg-2 tabular">{x.openTickets(cp.openTickets)}</span>
                    {cp.status === "inactive" && <Badge variant="muted">{x.inactive}</Badge>}
                    <ClientProductDialog orgId={org.id} cp={cp} />
                  </div>
                ))}
              </Card>
            )}
          </Section>
        </TabsContent>

        <TabsContent value="pengguna">
          <Section
            title={d.users.title}
            description={x.usersHint}
            actions={<UserDialog orgId={org.id} products={org.clientProducts} />}
          >
            {org.users.length === 0 ? (
              <EmptyState icon={<Users />} title={d.users.empty} description={x.noUsersHint} />
            ) : (
              <Card className="overflow-hidden">
                {org.users.map((u) => (
                  <div key={u.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2.5 text-sm last:border-b-0", u.status === "inactive" && "text-fg-3")}>
                    <Avatar name={u.name} />
                    <div className="flex min-w-48 flex-1 flex-col">
                      <span className="font-medium">{u.name}</span>
                      <span className="text-xs text-fg-2">{u.email}</span>
                    </div>
                    <Badge variant={u.role === "admin" ? "outline" : "subtle"}>{d.users.role[u.role]}</Badge>
                    <span className="hidden max-w-56 truncate text-xs text-fg-2 md:inline">
                      {u.role === "admin" ? d.users.allProducts : u.productIds.map((p) => productName.get(p)).filter(Boolean).join(", ") || d.users.noProducts}
                    </span>
                    <span className="w-36 text-right text-xs text-fg-3">
                      {u.status === "active" && u.lastLoginAt ? <>{d.users.lastLogin} <Time iso={u.lastLoginAt} /></> : d.users.status[u.status]}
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
            title={x.tabAccess}
            description={x.accessHint}
            actions={<GrantAccessDialog orgId={org.id} developers={org.developers} products={org.clientProducts} />}
          >
            {org.developerAccess.length === 0 ? (
              <EmptyState
                icon={<KeyRound />}
                title={x.noDevelopers}
                description={org.developers.length ? x.onlySuperAdminSees : x.noDeveloperAccounts}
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
                      {g.scope === "organization" ? x.wholeOrg : g.productName}
                    </Badge>
                    <span className="w-36 text-right text-xs text-fg-3">{x.since} <Time iso={g.grantedAt} /></span>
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
