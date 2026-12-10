"use client";

import * as React from "react";
import { GitBranch, KeyRound, RefreshCw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/overlay";
import { Section } from "@/components/app/page-header";
import { FormMessage } from "@/components/admin/org-dialogs";
import { useSubmit } from "@/components/admin/use-submit";
import { CopyBlock } from "@/components/admin/widget-keys";
import { Time, useI18n } from "@/components/app/i18n";
import type { GitHubIntegration } from "@/lib/git";

const SECRET_PATH = "/admin/integrations/github/secret";

/** Pengaturan → Integrasi → GitHub (Super Admin): URL webhook, rahasia tampil sekali, pengiriman terakhir. */
export function GitHubIntegrationCard({ data }: { data: GitHubIntegration }) {
  const { d, fmt } = useI18n();
  const x = d.git;
  const last = data.lastDelivery;

  return (
    <Section title={x.github} description={x.githubText}>
      <Card className="flex flex-col gap-4 p-4">
        <CopyBlock label={x.webhookUrl} value={data.webhookUrl} />
        <Row label={x.contentType} value={<code className="font-mono text-xs">application/json</code>} />
        <Row label={x.events} value={x.eventsValue} />

        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium">{x.secret}</span>
            {data.encryptionReady && (
              <div className="flex gap-1">
                <CreateSecretDialog regenerate={data.configured} />
                {data.configured && <DeleteSecretDialog />}
              </div>
            )}
          </div>
          {!data.encryptionReady ? (
            <FormMessage text={x.noEncryption} />
          ) : data.configured && data.secretCreatedAt ? (
            <p className="flex items-center gap-2 text-sm text-fg-2">
              <KeyRound className="size-4 shrink-0 text-fg-3" />
              {x.secretSet(fmt.dateTime(data.secretCreatedAt), data.secretCreatedBy)}
            </p>
          ) : (
            <p className="text-sm text-fg-2">{x.secretNone}</p>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <span className="text-sm font-medium">{x.lastDelivery}</span>
          {last ? (
            <div className="flex flex-col gap-1 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={last.result === "ok" ? "outline" : "muted"}>{x.result[last.result] ?? last.result}</Badge>
                <code className="font-mono text-xs">{last.event || "—"}</code>
                {last.repo && <span className="text-fg-2">{last.repo}</span>}
                <span className="ml-auto text-xs text-fg-3">
                  <Time iso={last.at} />
                </span>
              </div>
              {(last.event === "push" || last.event === "pull_request") && last.result === "ok" && (
                <p className="text-xs text-fg-2">
                  {x.recorded(last.recorded)}
                  {last.tickets && last.tickets.length > 0 && ` · ${last.tickets.join(", ")}`}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-fg-2">{x.noDelivery}</p>
          )}
        </div>

        <div className="flex gap-2 rounded-md border border-line bg-sunken p-3 text-xs text-fg-2">
          <GitBranch className="size-4 shrink-0 text-fg-3" />
          <p>
            <span className="font-medium text-fg">{x.howTo}. </span>
            {x.howToText}
          </p>
        </div>
      </Card>
    </Section>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 text-sm sm:flex-row sm:gap-3">
      <span className="shrink-0 font-medium sm:w-32">{label}</span>
      <span className="min-w-0 text-fg-2">{value}</span>
    </div>
  );
}

function CreateSecretDialog({ regenerate }: { regenerate: boolean }) {
  const { d } = useI18n();
  const x = d.git;
  const [open, setOpen] = React.useState(false);
  const [secret, setSecret] = React.useState("");
  const { submit, pending, message, reset } = useSubmit();

  async function create() {
    const res = await submit<{ secret: string }>(SECRET_PATH, null);
    if (res?.data) setSecret(res.data.secret);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setSecret(""); // rahasia tidak disimpan setelah dialog ditutup
        if (o) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant={regenerate ? "ghost" : "primary"}>
          {regenerate ? <RefreshCw /> : <KeyRound />}
          {regenerate ? x.regenerate : x.create}
        </Button>
      </DialogTrigger>
      <DialogContent className={secret ? "sm:max-w-xl" : undefined}>
        {secret ? (
          <>
            <DialogBody>
              <DialogTitle>{x.onceTitle}</DialogTitle>
              <DialogDescription>{x.onceText}</DialogDescription>
              <CopyBlock label={x.secret} value={secret} />
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="primary" onClick={() => setOpen(false)}>
                {x.done}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogBody>
              <DialogTitle>{regenerate ? x.regenerateTitle : x.create}</DialogTitle>
              <DialogDescription>{regenerate ? x.regenerateText : x.onceText}</DialogDescription>
              <FormMessage text={message} />
            </DialogBody>
            <DialogFooter>
              <Button type="button" onClick={() => setOpen(false)}>
                {x.cancel}
              </Button>
              <Button type="button" variant="primary" disabled={pending} onClick={create}>
                {pending ? x.creating : regenerate ? x.regenerate : x.create}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DeleteSecretDialog() {
  const { d } = useI18n();
  const x = d.git;
  const [open, setOpen] = React.useState(false);
  const { submit, pending, message, reset } = useSubmit();
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost">
          <Trash2 />
          {x.remove}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogBody>
          <DialogTitle>{x.removeTitle}</DialogTitle>
          <DialogDescription>{x.removeText}</DialogDescription>
          <FormMessage text={message} />
        </DialogBody>
        <DialogFooter>
          <Button type="button" onClick={() => setOpen(false)}>
            {x.cancel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={async () => {
              if (await submit(SECRET_PATH, null, "DELETE")) setOpen(false);
            }}
          >
            {pending ? x.removing : x.remove}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
