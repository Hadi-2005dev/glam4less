// Pure content operations used by the editor (no React here).
import type { EditTarget, FreePos, Node, RichText, SiteContent, StyleProps } from "@/lib/site/types";
import {
  duplicateNode,
  findNode,
  insertNodes,
  isContainerType,
  moveNode,
  newId,
  removeNode,
  updateNodeIn,
  zoneNodes,
  type Zone,
} from "@/lib/site/tree";
import { canvasPosFor } from "@/lib/site/presets";

export type Bp = "desktop" | "mobile";

/** Text edited in place on the page. */
export function applyText(content: SiteContent, target: EditTarget, value: RichText): SiteContent {
  if (target.kind === "node") {
    return updateNodeIn(content, target.id, (n) => {
      if (n.type === "button") return { ...n, props: { ...n.props, label: typeof value === "string" ? value : value.map((r) => r.t).join("") } };
      return { ...n, props: { ...n.props, text: value } };
    });
  }
  if (target.kind === "text") {
    const v = typeof value === "string" ? value : value.map((r) => r.t).join("");
    return { ...content, texts: { ...content.texts, [target.key]: v } };
  }
  if (target.kind === "header") {
    const h = content.header;
    const plain = typeof value === "string" ? value : value.map((r) => r.t).join("");
    if (target.part === "topbar") return { ...content, header: { ...h, topbar: { ...h.topbar, text: value } } };
    if (target.part === "logo") return { ...content, header: { ...h, logo: { ...h.logo, text: value } } };
    if (target.part === "simple") return { ...content, header: { ...h, simple: { ...h.simple, backLabel: plain } } };
    if (target.part.startsWith("nav:")) {
      const id = target.part.slice(4);
      return {
        ...content,
        header: {
          ...h,
          nav: h.nav.map((it) =>
            it.id === id
              ? { ...it, label: plain }
              : it.children?.some((c) => c.id === id)
              ? { ...it, children: it.children.map((c) => (c.id === id ? { ...c, label: plain } : c)) }
              : it
          ),
        },
      };
    }
  }
  return content;
}

function cleanStyle(s: StyleProps): StyleProps | undefined {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(s)) if (v !== undefined && v !== null && v !== "") out[k] = v;
  return Object.keys(out).length ? (out as StyleProps) : undefined;
}

/** Merge a style patch into the desktop style or the mobile overrides (undefined removes a key). */
export function patchStyle(content: SiteContent, id: string, patch: StyleProps, bp: Bp): SiteContent {
  return updateNodeIn(content, id, (n) => {
    const key = bp === "mobile" ? "mobile" : "style";
    const next = cleanStyle({ ...(n[key] ?? {}), ...patch });
    const out = { ...n, [key]: next };
    if (!next) delete out[key];
    return out;
  });
}

export function patchProps(content: SiteContent, id: string, patch: Record<string, unknown>): SiteContent {
  return updateNodeIn(content, id, (n) => ({ ...n, props: { ...n.props, ...patch } }));
}

export function patchNode(content: SiteContent, id: string, patch: Partial<Node>): SiteContent {
  return updateNodeIn(content, id, (n) => {
    const out = { ...n, ...patch } as Node;
    for (const [k, v] of Object.entries(patch)) if (v === undefined) delete (out as Record<string, unknown>)[k];
    return out;
  });
}

export function setPos(content: SiteContent, id: string, pos: FreePos, mobile: boolean): SiteContent {
  const round = (v: number) => Math.round(v * 100) / 100;
  const clean: FreePos = { x: round(pos.x), y: round(pos.y), w: round(pos.w) };
  if (pos.h !== undefined) clean.h = round(pos.h);
  return updateNodeIn(content, id, (n) => (mobile ? { ...n, mpos: clean } : { ...n, pos: clean }));
}

/** Where new blocks go: inside the selected container, or right after the selected block. */
export function insertionPoint(
  content: SiteContent,
  selectedId: string | null,
  pageKey: string
): { zone: Zone; parentId: string | null; index: number; parent: Node | null } {
  const f = selectedId ? findNode(content, selectedId) : null;
  if (f) {
    if (isContainerType(f.node.type) && f.node.type !== "slider") {
      return { zone: f.zone, parentId: f.node.id, index: f.node.children?.length ?? 0, parent: f.node };
    }
    return { zone: f.zone, parentId: f.parent?.id ?? null, index: f.index + 1, parent: f.parent };
  }
  const zone: Zone = { kind: "page", page: pageKey };
  return { zone, parentId: null, index: zoneNodes(content, zone).length, parent: null };
}

/** Wraps loose blocks so they can live at the top level of a page. */
export function asSection(node: Node): Node {
  if (node.type === "section") return node;
  return {
    id: newId(),
    type: "section",
    name: "Section",
    props: { contentWidth: 1100 },
    style: { padding: { top: 48, right: 24, bottom: 48, left: 24 }, direction: "column", alignItems: "center", gap: 16 },
    mobile: { padding: { top: 32, right: 16, bottom: 32, left: 16 } },
    children: [node],
  };
}

/**
 * Inserts a block or a section where it makes sense and returns the id to
 * select afterwards.
 */
export function insertSmart(
  content: SiteContent,
  node: Node,
  selectedId: string | null,
  pageKey: string
): { content: SiteContent; id: string } {
  // A whole section always goes between sections (after the selected one).
  if (node.type === "section") {
    let zone: Zone = { kind: "page", page: pageKey };
    let index = zoneNodes(content, zone).length;
    const f = selectedId ? findNode(content, selectedId) : null;
    if (f) {
      zone = f.zone;
      const top = f.path[0] ?? f.node;
      index = zoneNodes(content, zone).findIndex((n) => n.id === top.id) + 1;
    }
    return { content: insertNodes(content, zone, null, index, [node]), id: node.id };
  }
  const at = insertionPoint(content, selectedId, pageKey);
  let toInsert = node;
  if (at.parentId === null) toInsert = asSection(node);
  if (at.parent?.type === "canvas" && !toInsert.pos) {
    toInsert = { ...toInsert, pos: canvasPosFor(toInsert) };
  }
  return { content: insertNodes(content, at.zone, at.parentId, at.index, [toInsert]), id: node.id };
}

export function moveSibling(content: SiteContent, id: string, dir: -1 | 1): SiteContent {
  const f = findNode(content, id);
  if (!f) return content;
  const siblings = f.parent ? f.parent.children ?? [] : zoneNodes(content, f.zone);
  const to = f.index + dir;
  if (to < 0 || to >= siblings.length) return content;
  return moveNode(content, id, { zone: f.zone, parentId: f.parent?.id ?? null, index: dir > 0 ? to + 1 : to });
}

/** True when the node is, or contains, a block that must stay (the main catalog). */
export function hasLocked(n: Node): boolean {
  return !!n.locked || !!n.children?.some(hasLocked);
}

export function deleteNode(content: SiteContent, id: string): { content: SiteContent; next: string | null } {
  const f = findNode(content, id);
  if (!f || hasLocked(f.node)) return { content, next: id };
  const siblings = f.parent ? f.parent.children ?? [] : zoneNodes(content, f.zone);
  const next = siblings[f.index + 1]?.id ?? siblings[f.index - 1]?.id ?? f.parent?.id ?? null;
  return { content: removeNode(content, id), next };
}

export function duplicate(content: SiteContent, id: string): { content: SiteContent; id: string | null } {
  const f = findNode(content, id);
  if (!f || hasLocked(f.node)) return { content, id: null };
  const r = duplicateNode(content, id);
  return { content: r.content, id: r.newId };
}

/** Changes a media block into another kind (photo -> animation / video) keeping its look and place. */
export function convertMedia(content: SiteContent, id: string, type: "image" | "video" | "lottie"): SiteContent {
  return updateNodeIn(content, id, (n) => {
    if (n.type === type) return n;
    const props: Record<string, unknown> =
      type === "image"
        ? { src: "", alt: "" }
        : type === "video"
        ? { src: "", autoplay: true, loop: true, muted: true, controls: false }
        : { src: "", loop: true, speed: 1 };
    const names: Record<string, string> = { image: "Image", video: "Vidéo", lottie: "Animation" };
    return { ...n, type, name: names[type], props };
  });
}

export function nodeLabel(n: Node, typeNames: Record<string, string>): string {
  if (n.name) return n.name;
  return typeNames[n.type] ?? "Élément";
}
