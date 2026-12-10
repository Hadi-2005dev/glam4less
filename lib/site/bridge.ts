// Messages exchanged between the editor (parent window) and the live preview
// (the real site, loaded in an iframe). Both sides are the same origin.
import type { EditTarget, FreePos, RichText, SiteContent, StyleProps } from "./types";

export type Device = "desktop" | "tablet" | "mobile";

export type ToPreview =
  | { type: "g4l:content"; content: SiteContent; editing: boolean; device: Device }
  | { type: "g4l:mode"; editing: boolean }
  | { type: "g4l:select"; target: EditTarget | null; scroll?: boolean }
  | { type: "g4l:hover"; target: EditTarget | null }
  | { type: "g4l:navigate"; path: string }
  | { type: "g4l:replay"; id: string }
  /** plays the opening animation in the preview, with the settings being edited */
  | { type: "g4l:intro" };

export type NodeAction = "delete" | "duplicate" | "up" | "down" | "parent" | "add" | "edit-text";

export type FromPreview =
  | { type: "g4l:hello"; path: string }
  | { type: "g4l:location"; path: string; pageKey: string | null }
  | { type: "g4l:rendered" }
  | { type: "g4l:select"; target: EditTarget | null }
  | { type: "g4l:text"; target: EditTarget; value: RichText }
  | { type: "g4l:pos"; id: string; pos: FreePos; mobile: boolean }
  | { type: "g4l:style"; id: string; patch: StyleProps; mobile: boolean }
  | { type: "g4l:action"; id: string; action: NodeAction }
  | { type: "g4l:key"; key: string; ctrl: boolean; shift: boolean }
  /** "Modifier" was tapped on a product card: open that product's form in the editor. */
  | { type: "g4l:product"; id: string };

export function isFromPreview(data: unknown): data is FromPreview {
  return !!data && typeof data === "object" && typeof (data as { type?: unknown }).type === "string" && (data as { type: string }).type.startsWith("g4l:");
}

export function targetKey(t: EditTarget | null | undefined): string {
  if (!t) return "";
  switch (t.kind) {
    case "node":
      return `node:${t.id}`;
    case "header":
      return `header:${t.part}`;
    case "text":
      return `text:${t.key}`;
    case "theme":
      return "theme";
  }
}

export function parseTargetKey(key: string | null | undefined): EditTarget | null {
  if (!key) return null;
  if (key === "theme") return { kind: "theme" };
  const i = key.indexOf(":");
  if (i < 0) return null;
  const kind = key.slice(0, i);
  const rest = key.slice(i + 1);
  if (kind === "node") return { kind: "node", id: rest };
  if (kind === "header") return { kind: "header", part: rest };
  if (kind === "text") return { kind: "text", key: rest };
  return null;
}
