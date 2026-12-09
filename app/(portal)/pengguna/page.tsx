import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState, MetricCard, PageBody, PageHeader } from "@/components/app/page-header";
import { UserDialog } from "@/components/admin/org-dialogs";
import { ListSkeleton } from "@/components/tickets/ticket-list";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import type { OrgUsersView } from "@/lib/admin";
import { getI18n } from "@/lib/i18n/server";
import { Time } from "@/components/app/i18n";
import { cn } from "@/lib/utils";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Pengguna", "Users");

export default function PenggunaPage() {
  return (
    <PageBody>
      <Suspense fallback={<ListSkeleton />}>
        <Content />
      </Suspense>
    </PageBody>
  );
}

async function Content() {
  const me = await getCurrentUser();
  // Hanya Admin Klien; API juga menolak peran lain dengan 403.
  if (me.user.clientRole !== "admin") redirect("/");
  const [v, { d }] = await Promise.all([apiGet<OrgUsersView>("/org/users"), getI18n()]);
  const products = v.products.map((p) => ({ id: p.id, productName: p.name, status: "active" as const }));
  const productName = new Map(v.products.map((p) => [p.id, p.name]));
  const full = v.maxUsers !== null && v.userCount >= v.maxUsers;

  return (
    <>
      <PageHeader
        title={d.users.title}
        description={v.allowedEmailDomains.length ? d.users.descDomains(v.allowedEmailDomains.join(", ")) : d.users.desc}
        actions={<UserDialog products={products} />}
      />
      <div className="grid grid-cols-2 gap-3">
        <MetricCard label={d.users.seatsUsed} value={v.maxUsers ? d.users.ofMax(v.userCount, v.maxUsers) : v.userCount} mono />
        <MetricCard label={d.users.clientAdmins} value={d.users.ofMax(v.adminCount, v.maxAdmins)} mono />
      </div>
      {full && (
        <p role="status" className="rounded-md border border-line-strong bg-sunken px-3 py-2 text-sm">
          {d.users.limitReached}
        </p>
      )}
      {v.users.length === 0 ? (
        <EmptyState icon={<Users />} title={d.users.empty} />
      ) : (
        <Card className="overflow-hidden">
          {v.users.map((u) => (
            <div key={u.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2.5 text-sm last:border-b-0", u.status === "inactive" && "text-fg-3")}>
              <Avatar name={u.name} />
              <div className="flex min-w-48 flex-1 flex-col">
                <span className="font-medium">
                  {u.name}
                  {u.id === me.user.id && <span className="font-normal text-fg-3"> ({d.users.you})</span>}
                </span>
                <span className="text-xs text-fg-2">{u.email}</span>
              </div>
              <Badge variant={u.role === "admin" ? "outline" : "subtle"}>{d.users.role[u.role]}</Badge>
              <span className="hidden max-w-56 truncate text-xs text-fg-2 md:inline">
                {u.role === "admin" ? d.users.allProducts : u.productIds.map((p) => productName.get(p)).filter(Boolean).join(", ") || d.users.noProducts}
              </span>
              <span className="w-36 text-right text-xs text-fg-3">
                {u.status === "active" && u.lastLoginAt ? <>{d.users.lastLogin} <Time iso={u.lastLoginAt} /></> : d.users.status[u.status]}
              </span>
              <UserDialog user={u} products={products} />
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
