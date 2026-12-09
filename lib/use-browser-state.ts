"use client";

// Hook kecil untuk membaca keadaan browser (media query, localStorage) tanpa setState di dalam effect.
// Di server keduanya mengembalikan nilai bawaan; di browser langsung nilai sebenarnya.

import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const mq = matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}

const STORAGE_EVENT = "hd-storage";

function readStorage(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function useStoredValue(key: string) {
  return useSyncExternalStore(
    (onChange) => {
      const handler = (e: Event) => {
        if (e instanceof StorageEvent ? e.key === key : (e as CustomEvent<string>).detail === key) onChange();
      };
      addEventListener("storage", handler);
      addEventListener(STORAGE_EVENT, handler);
      return () => {
        removeEventListener("storage", handler);
        removeEventListener(STORAGE_EVENT, handler);
      };
    },
    () => readStorage(key),
    () => null,
  );
}

export function setStoredValue(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
  dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: key }));
}
