import type { Node, PageDoc, SiteContent } from "./types";

export function newId(prefix = "n") {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}${rand}`;
}

/** Deep copy of a node (or list) with fresh ids everywhere. */
export function cloneWithNewIds<T extends Node | Node[]>(input: T): T {
  const walk = (n: Node): Node => ({
    ...structuredClone(n),
    id: newId(),
    children: n.children?.map(walk),
  });
  return (Array.isArray(input) ? input.map(walk) : walk(input as Node)) as T;
}

export type Zone = { kind: "page"; page: string } | { kind: "footer" };

export function zoneNodes(content: SiteContent, zone: Zone): Node[] {
  return zone.kind === "footer" ? content.footer : content.pages[zone.page]?.sections ?? [];
}

export function setZoneNodes(content: SiteContent, zone: Zone, nodes: Node[]): SiteContent {
  if (zone.kind === "footer") return { ...content, footer: nodes };
  const page = content.pages[zone.page];
  if (!page) return content;
  return { ...content, pages: { ...content.pages, [zone.page]: { ...page, sections: nodes } } };
}

export type Found = {
  node: Node;
  parent: Node | null;
  index: number;
  path: Node[]; // ancestors from the top, excluding the node
  zone: Zone;
};

export function findInList(list: Node[], id: string, zone: Zone, path: Node[] = []): Found | null {
  for (let i = 0; i < list.length; i++) {
    const n = list[i];
    if (n.id === id) return { node: n, parent: path[path.length - 1] ?? null, index: i, path, zone };
    if (n.children?.length) {
      const f = findInList(n.children, id, zone, [...path, n]);
      if (f) return f;
    }
  }
  return null;
}

export function findNode(content: SiteContent, id: string): Found | null {
  for (const key of Object.keys(content.pages)) {
    const f = findInList(content.pages[key].sections, id, { kind: "page", page: key });
    if (f) return f;
  }
  return findInList(content.footer, id, { kind: "footer" });
}

/** Returns a new list where the node with `id` is replaced by fn(node). */
export function mapNode(list: Node[], id: string, fn: (n: Node) => Node | null): Node[] {
  const out: Node[] = [];
  for (const n of list) {
    if (n.id === id) {
      const r = fn(n);
      if (r) out.push(r);
      continue;
    }
    if (n.children?.length) {
      const children = mapNode(n.children, id, fn);
      out.push(children === n.children ? n : { ...n, children });
    } else {
      out.push(n);
    }
  }
  // keep referential equality when nothing changed
  return out.length === list.length && out.every((n, i) => n === list[i]) ? list : out;
}

export function updateNodeIn(content: SiteContent, id: string, fn: (n: Node) => Node | null): SiteContent {
  const f = findNode(content, id);
  if (!f) return content;
  return setZoneNodes(content, f.zone, mapNode(zoneNodes(content, f.zone), id, fn));
}

export function removeNode(content: SiteContent, id: string): SiteContent {
  return updateNodeIn(content, id, () => null);
}

/** Insert `nodes` into the children of `parentId` (null = top level of the zone) at `index`. */
export function insertNodes(
  content: SiteContent,
  zone: Zone,
  parentId: string | null,
  index: number,
  nodes: Node[]
): SiteContent {
  const list = zoneNodes(content, zone);
  if (parentId === null) {
    const next = [...list];
    next.splice(Math.max(0, Math.min(index, next.length)), 0, ...nodes);
    return setZoneNodes(content, zone, next);
  }
  return setZoneNodes(
    content,
    zone,
    mapNode(list, parentId, (p) => {
      const children = [...(p.children ?? [])];
      children.splice(Math.max(0, Math.min(index, children.length)), 0, ...nodes);
      return { ...p, children };
    })
  );
}

export function isDescendant(node: Node, id: string): boolean {
  return !!node.children?.some((c) => c.id === id || isDescendant(c, id));
}

/** Move a node next to / inside another node. */
export function moveNode(
  content: SiteContent,
  id: string,
  target: { zone: Zone; parentId: string | null; index: number }
): SiteContent {
  const f = findNode(content, id);
  if (!f) return content;
  if (target.parentId && (target.parentId === id || isDescendant(f.node, target.parentId))) return content;
  let index = target.index;
  const sameParent = (f.parent?.id ?? null) === target.parentId && sameZone(f.zone, target.zone);
  if (sameParent && f.index < index) index -= 1;
  const without = removeNode(content, id);
  const moved = { ...f.node };
  return insertNodes(without, target.zone, target.parentId, index, [moved]);
}

export function sameZone(a: Zone, b: Zone) {
  return a.kind === b.kind && (a.kind === "footer" || a.page === (b as { page: string }).page);
}

export function duplicateNode(content: SiteContent, id: string): { content: SiteContent; newId: string | null } {
  const f = findNode(content, id);
  if (!f) return { content, newId: null };
  const copy = cloneWithNewIds(f.node);
  delete copy.locked;
  if (copy.pos) copy.pos = { ...copy.pos, x: Math.min(copy.pos.x + 3, 90), y: Math.min(copy.pos.y + 3, 90) };
  if (copy.mpos) copy.mpos = { ...copy.mpos, x: Math.min(copy.mpos.x + 3, 90), y: Math.min(copy.mpos.y + 3, 90) };
  return {
    content: insertNodes(content, f.zone, f.parent?.id ?? null, f.index + 1, [copy]),
    newId: copy.id,
  };
}

export function walkNodes(list: Node[], fn: (n: Node, parent: Node | null) => void, parent: Node | null = null) {
  for (const n of list) {
    fn(n, parent);
    if (n.children) walkNodes(n.children, fn, n);
  }
}

export function allNodes(content: SiteContent): Node[] {
  const out: Node[] = [];
  for (const p of Object.values(content.pages)) walkNodes(p.sections, (n) => out.push(n));
  walkNodes(content.footer, (n) => out.push(n));
  return out;
}

export function isContainerType(type: Node["type"]) {
  return type === "section" || type === "container" || type === "canvas" || type === "slider";
}

export function pageKeys(content: SiteContent) {
  const order = ["home", "about", "shipping"];
  return Object.keys(content.pages).sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    return (content.pages[a].title || a).localeCompare(content.pages[b].title || b);
  });
}

export function pagePath(key: string) {
  if (key === "home") return "/";
  return `/${key}`;
}

export function pageKeyFromPath(pathname: string, content: SiteContent): string | null {
  if (pathname === "/" || pathname === "") return "home";
  const slug = pathname.replace(/^\/+|\/+$/g, "").split("/")[0];
  return content.pages[slug] && !pathname.slice(1).includes("/") ? slug : null;
}

export function emptyPage(title: string): PageDoc {
  return { title, header: "main", footer: true, sections: [] };
}
