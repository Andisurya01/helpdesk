import { PageBody, PageHeader } from "@/components/app/page-header";
import { NotificationList } from "@/components/account/notification-list";

export const metadata = { title: "Notifikasi" };

export default function NotifikasiPage() {
  return (
    <PageBody className="max-w-2xl">
      <PageHeader title="Notifikasi" description="Pembaruan tiket yang Anda laporkan, tangani, atau ikuti." />
      <NotificationList />
    </PageBody>
  );
}
