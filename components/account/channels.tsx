"use client";

import * as React from "react";
import { BellRing, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/components/app/i18n";
import { apiSend } from "@/lib/client-api";

export type MyChannels = {
  push: { available: boolean; publicKey?: string; devices: number };
  telegram: { available: boolean; chatId: string | null };
};

type PushState = "loading" | "unsupported" | "denied" | "off" | "on";

function keyBytes(base64url: string) {
  const s = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function currentSubscription() {
  // serviceWorker.ready tidak pernah selesai bila pendaftaran gagal (mis. jendela privat): batasi 5 detik.
  const reg = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("sw")), 5000)),
  ]);
  return { reg, sub: await reg.pushManager.getSubscription() };
}

/** Status web push di browser ini: dukungan, izin, dan langganan yang sudah ada. */
async function detectPushState(): Promise<PushState> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  try {
    const { sub } = await currentSubscription();
    return sub ? "on" : "off";
  } catch {
    return "unsupported";
  }
}

/** Notifikasi di perangkat (web push) dan Telegram (khusus internal). */
export function ChannelSettings({ initial, internal }: { initial: MyChannels; internal: boolean }) {
  const { d } = useI18n();
  const c = d.channels;
  const [state, setState] = React.useState<PushState>("loading");
  const [message, setMessage] = React.useState("");
  const [pending, setPending] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    void detectPushState().then((s) => alive && setState(s));
    return () => {
      alive = false;
    };
  }, []);

  async function enable() {
    if (!initial.push.publicKey) return;
    setPending(true);
    setMessage("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const { reg } = await currentSubscription();
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(initial.push.publicKey) });
      const res = await apiSend("/me/push", sub.toJSON());
      if (!res.ok) {
        await sub.unsubscribe();
        setMessage(res.message);
        return;
      }
      setState("on");
      setMessage(c.enabled);
    } catch {
      setMessage(c.failed);
    } finally {
      setPending(false);
    }
  }

  async function disable() {
    setPending(true);
    setMessage("");
    try {
      const { sub } = await currentSubscription();
      if (sub) {
        await apiSend("/me/push", { endpoint: sub.endpoint }, "DELETE");
        await sub.unsubscribe();
      }
      setState("off");
    } finally {
      setPending(false);
    }
  }

  async function test() {
    setPending(true);
    setMessage("");
    const { sub } = await currentSubscription();
    const res = sub ? await apiSend("/me/push/test", { endpoint: sub.endpoint }) : null;
    setPending(false);
    if (res && !res.ok) {
      setMessage(res.message);
      if (res.status === 410) setState("off");
    } else {
      setMessage(c.testSent);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <BellRing className="mt-0.5 size-4 shrink-0 text-fg-2" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="text-sm font-medium">{c.pushTitle}</p>
            <p className="text-sm text-fg-2">{c.pushHint}</p>
            <p className="text-xs text-fg-3">
              {!initial.push.available
                ? c.pushOffServer
                : state === "unsupported"
                  ? c.unsupported
                  : state === "denied"
                    ? c.denied
                    : state === "on"
                      ? c.onHere
                      : state === "off"
                        ? c.offHere
                        : d.common.loading}
            </p>
          </div>
        </div>
        {initial.push.available && (state === "on" || state === "off") && (
          <div className="flex flex-wrap gap-2 sm:pl-7">
            {state === "off" ? (
              <Button size="sm" variant="primary" disabled={pending} onClick={enable}>
                {c.enable}
              </Button>
            ) : (
              <>
                <Button size="sm" disabled={pending} onClick={test}>
                  {c.test}
                </Button>
                <Button size="sm" variant="ghost" disabled={pending} onClick={disable}>
                  {c.disable}
                </Button>
              </>
            )}
          </div>
        )}
        {message && (
          <p role="status" className="text-sm text-fg-2 sm:pl-7">
            {message}
          </p>
        )}
      </Card>
      {internal && <TelegramCard initial={initial.telegram} />}
    </div>
  );
}

function TelegramCard({ initial }: { initial: MyChannels["telegram"] }) {
  const { d } = useI18n();
  const c = d.channels;
  const [chatId, setChatId] = React.useState(initial.chatId ?? "");
  const [saved, setSaved] = React.useState(initial.chatId);
  const [error, setError] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [pending, setPending] = React.useState(false);

  async function save(value: string) {
    setPending(true);
    setError("");
    setStatus("");
    const res = await apiSend("/me/telegram", { chatId: value }, "PUT");
    setPending(false);
    if (!res.ok) {
      setError(res.fields.chatId ?? res.message);
      return;
    }
    setSaved(value || null);
    setChatId(value);
    setStatus(value ? c.telegramLinked : c.telegramUnlinked);
  }

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <Send className="mt-0.5 size-4 shrink-0 text-fg-2" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-sm font-medium">{c.telegramTitle}</p>
          <p className="text-sm text-fg-2">{c.telegramHint}</p>
          {!initial.available && <p className="text-xs text-fg-3">{c.telegramOffServer}</p>}
        </div>
      </div>
      {initial.available && (
        <form
          className="flex flex-col gap-2 sm:pl-7"
          onSubmit={(e) => {
            e.preventDefault();
            void save(chatId.trim());
          }}
        >
          <Field label={c.chatId} htmlFor="chatId" help={c.chatIdHelp} error={error}>
            <Input id="chatId" value={chatId} onChange={(e) => setChatId(e.target.value)} inputMode="numeric" className="max-w-56 font-mono" />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" variant="primary" disabled={pending || chatId.trim() === "" || chatId.trim() === saved}>
              {c.telegramSave}
            </Button>
            {saved && (
              <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => void save("")}>
                {c.telegramUnlink}
              </Button>
            )}
          </div>
          {status && (
            <p role="status" className="text-sm text-fg-2">
              {status}
            </p>
          )}
        </form>
      )}
    </Card>
  );
}
