"use client";

import { createContext, useContext } from "react";
import type { EditTarget, SiteContent } from "@/lib/site/types";
import type { Device } from "@/lib/site/bridge";
import type { Bp } from "./ops";

export type MediaKind = "image" | "video" | "lottie" | "audio" | "any";

export type EditorApi = {
  content: SiteContent;
  /** Change the content. Calls with the same `key` in a row are merged into one undo step. */
  update: (fn: (c: SiteContent) => SiteContent, key?: string) => void;
  selected: EditTarget | null;
  select: (t: EditTarget | null, opts?: { scroll?: boolean }) => void;
  hover: (t: EditTarget | null) => void;
  device: Device;
  setDevice: (d: Device) => void;
  /** Which style the inspector edits: desktop or the phone overrides. */
  bp: Bp;
  pageKey: string;
  /** False on pages built automatically (product page, order tracking...). */
  pageEditable: boolean;
  goToPage: (key: string) => void;
  openMedia: (kind: MediaKind, onPick: (url: string) => void) => void;
  replay: (id: string) => void;
  /** Plays the opening animation in the preview. */
  previewIntro: () => void;
  toast: (msg: string, tone?: "ok" | "error") => void;
  /** Opens a left panel (e.g. "add" after the "+" action). */
  openPanel: (panel: PanelKey) => void;
  canSave: boolean;
};

export type PanelKey = "add" | "layers" | "pages" | "theme" | "header" | "texts" | "settings" | "history";

export const EditorContext = createContext<EditorApi | null>(null);

export function useEditor() {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error("useEditor outside EditorContext");
  return ctx;
}
