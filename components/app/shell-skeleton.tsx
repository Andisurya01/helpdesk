import { Skeleton } from "@/components/ui/feedback";

/** Kerangka app shell selama sesi sedang dibaca (ditampilkan sangat singkat). */
export function ShellSkeleton() {
  return (
    <div className="flex min-h-dvh bg-page" aria-busy="true" aria-label="Memuat">
      <div className="hidden w-(--sidebar-w) shrink-0 flex-col gap-2 border-r border-line bg-sidebar p-3 md:flex">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="mt-2 h-4 w-3/4" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-3/5" />
      </div>
      <div className="flex flex-1 flex-col">
        <div className="h-topbar border-b border-line" />
        <div className="flex flex-col gap-4 p-6">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-24 w-full max-w-3xl" />
        </div>
      </div>
    </div>
  );
}
