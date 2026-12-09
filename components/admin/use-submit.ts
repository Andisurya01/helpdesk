"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { apiSend } from "@/lib/client-api";

/**
 * Kirim form ke API, simpan error per kolom, lalu muat ulang data halaman bila berhasil.
 * `fields.form` = pesan umum yang tidak terikat ke satu kolom (mis. batas akun tercapai).
 */
export function useSubmit() {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const [message, setMessage] = React.useState("");

  const submit = React.useCallback(
    async <T,>(path: string, body: unknown, method = "POST") => {
      setPending(true);
      setFields({});
      setMessage("");
      const res = await apiSend<T>(path, body, method);
      setPending(false);
      if (!res.ok) {
        setFields(res.fields);
        const keys = Object.keys(res.fields);
        setMessage(res.fields.form ?? (keys.length ? "" : res.message));
        const first = keys.find((k) => k !== "form");
        if (first) document.getElementById(first.replace(".", "-"))?.focus();
        return null;
      }
      router.refresh();
      return { data: res.data };
    },
    [router],
  );

  const reset = React.useCallback(() => {
    setFields({});
    setMessage("");
  }, []);

  /** Props untuk kontrol: id dan aria-invalid sesuai error kolom. */
  const control = (key: string) => ({
    id: key.replace(".", "-"),
    "aria-invalid": fields[key] ? true : undefined,
  });

  return { submit, pending, fields, message, reset, control };
}
