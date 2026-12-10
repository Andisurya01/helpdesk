"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BookOpen, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/overlay";
import { useI18n } from "@/components/app/i18n";
import { FormMessage } from "@/components/admin/org-dialogs";
import { useSubmit } from "@/components/admin/use-submit";

/**
 * "Jadikan artikel" di tiket internal yang Selesai: API membuat draf dari judul + balasan publik terakhir tim
 * (atau mengembalikan artikel yang sudah dibuat dari tiket ini), lalu editor dibuka.
 */
export function MakeArticle({ ticketNo }: { ticketNo: string }) {
  const { d } = useI18n();
  const x = d.kb;
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const { submit, pending, message, reset } = useSubmit();
  return (
    <Card>
      <CardContent className="flex flex-col gap-2 py-4 text-sm">
        <h3 className="font-medium">{x.title}</h3>
        <Dialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (o) reset();
          }}
        >
          <DialogTrigger asChild>
            <Button size="sm" className="self-start">
              <BookOpen />
              {x.makeArticle}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogBody>
              <DialogTitle>{x.makeArticleTitle}</DialogTitle>
              <DialogDescription>{x.makeArticleText}</DialogDescription>
              <p className="flex items-start gap-2 text-sm">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                {x.makeArticleWarning}
              </p>
              <FormMessage text={message} />
            </DialogBody>
            <DialogFooter>
              <Button type="button" onClick={() => setOpen(false)}>
                {x.cancel}
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={pending}
                onClick={async () => {
                  const res = await submit<{ id: string }>(`/tickets/${encodeURIComponent(ticketNo)}/kb-article`, {});
                  if (res?.data) router.push(`/internal/bantuan/${res.data.id}`);
                }}
              >
                {pending ? x.making : x.makeArticle}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
