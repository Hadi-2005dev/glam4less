"use client";

// The customer's favorites: product ids kept on their own phone (no account needed).
import { useSyncExternalStore } from "react";

const KEY = "glam4less-favorites";
const NONE: string[] = [];
let ids: string[] | null = null;
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // changed in another tab
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    ids = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function toggleFavorite(id: string) {
  const list = ids ?? read();
  ids = list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // storage refused (private browsing): kept until the page is closed
  }
  listeners.forEach((l) => l());
}

/** Last added first */
export function useFavorites(): string[] {
  return useSyncExternalStore(subscribe, () => (ids ??= read()), () => NONE);
}
