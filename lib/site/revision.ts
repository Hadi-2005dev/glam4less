"use client";

import { useSyncExternalStore } from "react";

// After text is edited in place (contentEditable), the browser has changed the
// DOM behind React's back. Bumping the element's revision remounts it so React
// renders it fresh from the saved content.
const revisions = new Map<string, number>();
const listeners = new Set<() => void>();

export function bumpRevision(key: string) {
  revisions.set(key, (revisions.get(key) ?? 0) + 1);
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useRevision(key: string) {
  return useSyncExternalStore(
    subscribe,
    () => revisions.get(key) ?? 0,
    () => 0
  );
}

/** Short stable hash, used to remount edited text when its value changes. */
export function hashKey(value: unknown): string {
  const s = typeof value === "string" ? value : JSON.stringify(value ?? "");
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
