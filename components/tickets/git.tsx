"use client";

import { ExternalLink, GitCommitHorizontal, GitMerge, GitPullRequest, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Time, useI18n } from "@/components/app/i18n";
import { shortRef, type GitInfo, type GitRef } from "@/lib/git";
import type { TicketDetail } from "@/lib/tickets";

function GitIcon({ type, state }: { type: GitInfo["type"]; state?: string }) {
  const cls = "size-4 shrink-0 text-fg-2";
  if (type === "commit") return <GitCommitHorizontal className={cls} />;
  return state === "merged" ? <GitMerge className={cls} /> : <GitPullRequest className={cls} />;
}

function RefLink({ type, refValue, url }: { type: GitInfo["type"]; refValue: string; url?: string }) {
  const text = shortRef(type, refValue);
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className="font-mono text-xs hover:underline">
      {text}
    </a>
  ) : (
    <span className="font-mono text-xs">{text}</span>
  );
}

/** Pesan timeline kind "git" (commit/PR dari GitHub). Hanya ada di detail tiket internal. */
export function GitMessage({ git, createdAt }: { git: GitInfo; createdAt: string }) {
  const { d } = useI18n();
  const x = d.git;
  const meta = [
    git.type === "pull_request" && git.action ? x.action[git.action] : "",
    git.author ? x.by(git.author) : "",
    git.branch ? x.onBranch(git.branch) : "",
  ].filter(Boolean);
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-dashed border-line-strong bg-sunken p-3">
      <div className="flex flex-wrap items-center gap-2">
        <GitIcon type={git.type} state={git.action} />
        <span className="text-sm font-medium">{git.type === "commit" ? x.commit : x.pullRequest}</span>
        {git.repoUrl ? (
          <a href={git.repoUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-fg-2 hover:underline">
            {git.repo}
          </a>
        ) : (
          <span className="text-xs text-fg-2">{git.repo}</span>
        )}
        <RefLink type={git.type} refValue={git.ref} url={git.url} />
        <Badge variant="outline">
          <Lock />
          {d.ticket.internalNote}
        </Badge>
        <span className="ml-auto text-xs text-fg-3">
          <Time iso={createdAt} />
        </span>
      </div>
      {git.title && <p className="text-sm break-words">{git.title}</p>}
      {meta.length > 0 && <p className="text-xs text-fg-2">{meta.join(" · ")}</p>}
    </div>
  );
}

/** Panel "Git" di detail tiket internal: commit dan PR yang menyebut tiket ini. */
export function GitPanel({ t }: { t: TicketDetail }) {
  const { d } = useI18n();
  const x = d.git;
  const refs: GitRef[] = t.gitRefs ?? [];
  return (
    <Card>
      <CardContent className="flex flex-col gap-2 py-4 text-sm">
        <h3 className="font-medium">{x.panel}</h3>
        {refs.length === 0 ? (
          <p className="text-xs text-fg-3">{x.panelEmpty(t.ticketNo)}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {refs.map((r) => (
              <li key={`${r.repository}|${r.type}|${r.ref}`} className="flex min-w-0 items-start gap-2">
                <GitIcon type={r.type} state={r.state} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <RefLink type={r.type} refValue={r.ref} url={r.url} />
                    <span className="truncate text-xs text-fg-3">{r.repository}</span>
                    {r.type === "pull_request" && r.state && (
                      <span className="ml-auto shrink-0 text-xs text-fg-2">{x.state[r.state] ?? r.state}</span>
                    )}
                  </div>
                  {r.title && <span className="truncate text-xs text-fg-2" title={r.title}>{r.title}</span>}
                </div>
                {r.url && (
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={x.openOnGitHub}
                    className="shrink-0 text-fg-3 hover:text-fg"
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
