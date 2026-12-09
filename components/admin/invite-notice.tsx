"use client";

import * as React from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiSend } from "@/lib/client-api";

/**
 * Untuk akun yang belum pernah masuk: keterangan undangan dan tombol "Kirim ulang undangan".
 * Undangan lama otomatis batal saat yang baru dikirim (API: POST …/:id/invite).
 */
export function InviteNotice({ path, email }: { path: string; email: string }) {
  const [state, setState] = React.useState<{ pending?: boolean; ok?: boolean; text?: string }>({});

  async function resend() {
    setState({ pending: true });
    const res = await apiSend(path, {});
    setState(res.ok ? { ok: true, text: `Undangan baru dikirim ke ${email}.` } : { text: res.fields.form ?? res.message });
  }

  return (
    <div className="flex flex-col gap-2 rounded-md border border-line bg-sunken px-3 py-2.5 text-sm">
      <p className="text-fg-2">Belum pernah masuk. Undangan berlaku 7 hari; kirim ulang bila sudah kedaluwarsa atau tidak diterima.</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" onClick={resend} disabled={state.pending || state.ok}>
          <Mail />
          {state.pending ? "Mengirim…" : "Kirim ulang undangan"}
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
