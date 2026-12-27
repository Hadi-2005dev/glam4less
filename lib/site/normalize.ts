import { CONTENT_VERSION, SYSTEM_PAGES, defaultContent, homeRows } from "./defaults";
import type { HeaderConfig, Node, PageDoc, SiteContent } from "./types";

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function merge<T extends object>(base: T, over: unknown): T {
  if (!isObj(over)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined) continue;
    const b = (base as Record<string, unknown>)[k];
    out[k] = isObj(b) && isObj(v) ? merge(b, v) : v;
  }
  return out as T;
}

function cleanNodes(list: unknown): Node[] | null {
  if (!Array.isArray(list)) return null;
  const out: Node[] = [];
  for (const raw of list) {
    if (!isObj(raw) || typeof raw.id !== "string" || typeof raw.type !== "string") continue;
    const n = { ...raw, props: isObj(raw.props) ? raw.props : {} } as Node;
    if (raw.children !== undefined) n.children = cleanNodes(raw.children) ?? [];
    out.push(n);
  }
  return out;
}

function cleanPage(raw: unknown, fallback: PageDoc | undefined): PageDoc | null {
  if (!isObj(raw)) return fallback ?? null;
  const sections = cleanNodes(raw.sections);
  return {
    ...(fallback ?? {}),
    ...raw,
    title: typeof raw.title === "string" ? raw.title : fallback?.title ?? "",
    header: raw.header === "simple" || raw.header === "none" || raw.header === "main" ? raw.header : fallback?.header ?? "main",
    footer: typeof raw.footer === "boolean" ? raw.footer : fallback?.footer ?? true,
    sections: sections ?? fallback?.sections ?? [],
    system: fallback?.system,
  } as PageDoc;
}

const isCatalog = (n: Node): boolean =>
  (n.type === "products" && (n.props as { source?: string }).source === "catalog") || (n.children ?? []).some(isCatalog);

/**
 * Pages saved before the rows of products existed: the rows are added once, just above the
 * catalog, and the rest of the page is left as it was. Once saved again (version 2), the page
 * is never touched any more: rows moved or removed in the editor stay so.
 */
function addHomeRows(home: PageDoc): PageDoc {
  const ids = new Set(home.sections.map((n) => n.id));
  const rows = homeRows().filter((n) => !ids.has(n.id));
  const at = home.sections.findIndex(isCatalog);
  const i = at < 0 ? home.sections.length : at;
  return { ...home, sections: [...home.sections.slice(0, i), ...rows, ...home.sections.slice(i)] };
}

/** Fills anything missing from stored content with the defaults. */
export function normalizeContent(raw: unknown): SiteContent {
  const d = defaultContent();
  if (!isObj(raw)) return d;

  const pages: Record<string, PageDoc> = {};
  const rawPages = isObj(raw.pages) ? raw.pages : {};
  for (const key of SYSTEM_PAGES) {
    const p = cleanPage(rawPages[key], d.pages[key]);
    if (p) pages[key] = p;
  }
  for (const [key, value] of Object.entries(rawPages)) {
    if (SYSTEM_PAGES.includes(key)) continue;
    const p = cleanPage(value, undefined);
    if (p) pages[key] = { ...p, system: false };
  }

  if ((typeof raw.version === "number" ? raw.version : 1) < 2 && isObj(rawPages.home) && Array.isArray(rawPages.home.sections)) pages.home = addHomeRows(pages.home);

  const header = merge<HeaderConfig>(d.header, raw.header);
  if (!Array.isArray(header.nav)) header.nav = d.header.nav;
  header.topbar.more = Array.isArray(header.topbar.more) ? header.topbar.more.filter((m): m is string => typeof m === "string") : [];
  if (!Array.isArray(header.drawer.links)) header.drawer.links = d.header.drawer.links;

  const settings = merge(d.settings, raw.settings);
  settings.deliveryZones = Array.isArray(settings.deliveryZones)
    ? settings.deliveryZones
        .filter((z) => isObj(z) && typeof z.name === "string")
        .map((z) => ({ name: z.name, fee: typeof z.fee === "number" && z.fee >= 0 ? z.fee : null }))
    : d.settings.deliveryZones;
  const di = d.settings.intro;
  const pair = (v: unknown, def: [string, string]): [string, string] =>
    Array.isArray(v) ? [typeof v[0] === "string" ? v[0] : def[0], typeof v[1] === "string" ? v[1] : def[1]] : def;
  settings.intro = {
    ...settings.intro,
    enabled: settings.intro.enabled === true,
    image: typeof settings.intro.image === "string" && settings.intro.image ? settings.intro.image : di.image,
    ribbon1: pair(settings.intro.ribbon1, di.ribbon1),
    ribbon2: pair(settings.intro.ribbon2, di.ribbon2),
    sound: settings.intro.sound !== false,
    style: ["doors", "curtain", "shutter", "lift", "zoom"].includes(settings.intro.style) ? settings.intro.style : di.style,
    ribbonColor: ["pink", "red", "black", "gold", "white"].includes(settings.intro.ribbonColor) ? settings.intro.ribbonColor : di.ribbonColor,
    soundUrl: typeof settings.intro.soundUrl === "string" ? settings.intro.soundUrl : "",
    autoOpen:
      typeof settings.intro.autoOpen === "number"
        ? settings.intro.autoOpen <= 0
          ? 0
          : Math.min(30, Math.max(2, settings.intro.autoOpen))
        : di.autoOpen,
  };
  if (!Array.isArray(settings.categories) || settings.categories.length === 0) {
    settings.categories = d.settings.categories;
  }

  return {
    version: CONTENT_VERSION,
    theme: merge(d.theme, raw.theme),
    header,
    footer: cleanNodes(raw.footer) ?? d.footer,
    pages,
    texts: { ...d.texts, ...(isObj(raw.texts) ? (raw.texts as Record<string, string>) : {}) },
    settings,
  };
}
