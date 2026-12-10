import Link from "next/link";
import { BookOpen, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState, Section } from "@/components/app/page-header";
import { ListRow } from "@/components/app/list-row";
import { Time } from "@/components/app/i18n";
import type { Dict } from "@/lib/i18n/dict";
import type { KBCard, KBGroup } from "@/lib/kb";
import { cn } from "@/lib/utils";

/** Isi artikel: teks biasa seperti balasan tiket (baris baru dipertahankan). */
export function ArticleBody({ body, className }: { body: string; className?: string }) {
  return <div className={cn("whitespace-pre-wrap break-words text-sm leading-relaxed", className)}>{body}</div>;
}

/** Form cari biasa (GET), jadi bekerja tanpa JavaScript dan hasilnya bisa dibagikan lewat URL. */
export function KBSearchForm({ action, q, d, hidden }: { action: string; q: string; d: Dict; hidden?: Record<string, string> }) {
  return (
    <form action={action} method="get" role="search" className="flex gap-2">
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <Input name="q" defaultValue={q} placeholder={d.kb.searchPlaceholder} aria-label={d.kb.search} className="min-w-0 flex-1" />
      <Button type="submit">
        <Search />
        {d.kb.searchButton}
      </Button>
    </form>
  );
}

export function KBCardRows({ items }: { items: KBCard[] }) {
  return (
    <Card className="overflow-hidden">
      {items.map((a) => (
        <ListRow
          key={a.id}
          title={
            <Link href={`/bantuan/${a.slug}?lang=${a.locale}`} className="hover:underline">
              {a.title}
            </Link>
          }
          subtitle={a.excerpt}
          meta={
            <span className="text-fg-3">
              <Time iso={a.updatedAt} format="short" />
            </span>
          }
        />
      ))}
    </Card>
  );
}

/** Daftar artikel pembaca per produk (artikel umum lebih dulu). */
export function KBGroups({ groups, d, q, emptyText }: { groups: KBGroup[]; d: Dict; q: string; emptyText?: string }) {
  if (groups.length === 0) {
    return q ? (
      <EmptyState icon={<Search />} title={d.kb.noResult(q)} />
    ) : (
      <EmptyState icon={<BookOpen />} title={emptyText ?? d.kb.empty} description={emptyText ? undefined : d.kb.emptyHint} />
    );
  }
  return (
    <>
      {groups.map((g) => (
        <Section key={g.productId ?? "general"} title={g.productName ?? d.kb.general}>
          <KBCardRows items={g.items} />
        </Section>
      ))}
    </>
  );
}
