"use client";

import * as React from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiSend } from "@/lib/client-api";
import { useI18n } from "@/components/app/i18n";

/**
 * Untuk akun yang belum pernah masuk: keterangan undangan dan tombol "Kirim ulang undangan".
 * Undangan lama otomatis batal saat yang baru dikirim (API: POST …/:id/invite).
 */
export function InviteNotice({ path, email }: { path: string; email: string }) {
  const { d } = useI18n();
  const [state, setState] = React.useState<{ pending?: boolean; ok?: boolean; text?: string }>({});

  async function resend() {
    setState({ pending: true });
    const res = await apiSend(path, {});
    setState(res.ok ? { ok: true, text: d.users.inviteSent(email) } : { text: res.fields.form ?? res.message });
  }

  return (
    <div className="flex flex-col gap-2 rounded-md border border-line bg-sunken px-3 py-2.5 text-sm">
      <p className="text-fg-2">{d.users.inviteNotice}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" onClick={resend} disabled={state.pending || state.ok}>
          <Mail />
          {state.pending ? d.ticket.sending : d.users.resendInvite}
        </Button>
        {state.text && (
          <span role={state.ok ? "status" : "alert"} className="text-xs text-fg-2">
            {state.text}
          </span>
        )}
      </div>
    </div>
  );
}
