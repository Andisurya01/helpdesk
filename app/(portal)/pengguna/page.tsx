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
import { CLIENT_ROLE_LABEL, USER_STATUS_LABEL, type OrgUsersView } from "@/lib/admin";
import { formatDateTime } from "@/lib/tickets";
import { cn } from "@/lib/utils";

export const metadata = { title: "Pengguna" };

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
  const v = await apiGet<OrgUsersView>("/org/users");
  const products = v.products.map((p) => ({ id: p.id, productName: p.name, status: "active" as const }));
  const productName = new Map(v.products.map((p) => [p.id, p.name]));
  const full = v.maxUsers !== null && v.userCount >= v.maxUsers;

  return (
    <>
      <PageHeader
        title="Pengguna"
        description={
          v.allowedEmailDomains.length
            ? `Akun di PT Anda. Email harus memakai domain ${v.allowedEmailDomains.join(", ")}.`
            : "Akun di PT Anda. Pengguna masuk dengan akun Google yang memakai email yang didaftarkan."
        }
        actions={<UserDialog products={products} />}
      />
      <div className="grid grid-cols-2 gap-3">
        <MetricCard label="Akun terpakai" value={v.maxUsers ? `${v.userCount} dari ${v.maxUsers}` : v.userCount} mono />
        <MetricCard label="Admin Klien" value={`${v.adminCount} dari ${v.maxAdmins}`} mono />
      </div>
      {full && (
        <p role="status" className="rounded-md border border-line-strong bg-sunken px-3 py-2 text-sm">
          Batas akun sudah tercapai. Nonaktifkan akun yang tidak dipakai, atau hubungi Tim Support untuk menaikkan batasnya.
        </p>
      )}
      {v.users.length === 0 ? (
        <EmptyState icon={<Users />} title="Belum ada pengguna" />
      ) : (
        <Card className="overflow-hidden">
          {v.users.map((u) => (
            <div key={u.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2.5 text-sm last:border-b-0", u.status === "inactive" && "text-fg-3")}>
              <Avatar name={u.name} />
              <div className="flex min-w-48 flex-1 flex-col">
                <span className="font-medium">
                  {u.name}
                  {u.id === me.user.id && <span className="font-normal text-fg-3"> (Anda)</span>}
                </span>
                <span className="text-xs text-fg-2">{u.email}</span>
              </div>
              <Badge variant={u.role === "admin" ? "outline" : "subtle"}>{CLIENT_ROLE_LABEL[u.role]}</Badge>
              <span className="hidden max-w-56 truncate text-xs text-fg-2 md:inline">
                {u.role === "admin" ? "Semua produk" : u.productIds.map((p) => productName.get(p)).filter(Boolean).join(", ") || "Belum ada akses produk"}
              </span>
              <span className="w-36 text-right text-xs text-fg-3">
                {u.status === "active" && u.lastLoginAt ? `Masuk ${formatDateTime(u.lastLoginAt)}` : USER_STATUS_LABEL[u.status]}
              </span>
              <UserDialog user={u} products={products} />
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
