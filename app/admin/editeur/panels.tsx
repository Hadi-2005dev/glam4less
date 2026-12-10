"use client";

import { useRef, useState } from "react";
import { ChevronDown, ChevronRight, Copy, EyeOff, FileText, GripVertical, Home, Lock, Plus, Trash2 } from "lucide-react";
import type { Node, PageDoc, SiteContent } from "@/lib/site/types";
import { BLOCKS, SECTIONS, TYPE_ICONS, TYPE_NAMES, canvasPosFor, headingBlock, textBlock } from "@/lib/site/presets";
import { RESERVED_SLUGS } from "@/lib/site/defaults";
import { cloneWithNewIds, findNode, isContainerType, moveNode, pageKeys, pagePath, updateNodeIn, type Zone } from "@/lib/site/tree";
import { useEditor } from "./context";
import { EdIcon } from "./EdIcon";
import { ColorInput, Field, Group, Segmented, TextInput, Toggle } from "./fields";
import { asSection, hasLocked, insertSmart, insertionPoint, nodeLabel, patchNode, patchProps } from "./ops";

// ---------------------------------------------------------------------------
// Add
// ---------------------------------------------------------------------------

function AutoPageNotice() {
  const ed = useEditor();
  return (
    <div className="p-4 space-y-3 text-sm text-zinc-600 leading-snug">
      <p>
        Cette page (fiche produit, suivi de commande…) est construite automatiquement à partir de vos produits. Vous pouvez y modifier les textes et
        l&apos;en-tête en cliquant dessus.
      </p>
      <button type="button" onClick={() => ed.goToPage("home")} className="w-full h-9 rounded-lg bg-rose-600 text-white text-sm font-semibold">
        Aller à la page d&apos;accueil
      </button>
    </div>
  );
}

export function AddPanel({ onDone }: { onDone?: () => void }) {
  const ed = useEditor();
  const [tab, setTab] = useState<"blocks" | "sections">("blocks");
  const selectedId = ed.selected?.kind === "node" ? ed.selected.id : null;
  const at = insertionPoint(ed.content, selectedId, ed.pageKey);
  const sel = selectedId ? findNode(ed.content, selectedId) : null;
  const where = !sel
    ? "à la fin de la page"
    : at.parentId === sel.node.id
    ? `dans « ${nodeLabel(sel.node, TYPE_NAMES)} »`
    : `après « ${nodeLabel(sel.node, TYPE_NAMES)} »`;

  const add = (make: () => Node) => {
    const node = make();
    // insertSmart always keeps the id of the inserted node (a loose block is
    // wrapped in a new section around it).
    const id = node.id;
    ed.update((c) => insertSmart(c, node, selectedId, ed.pageKey).content);
    ed.select({ kind: "node", id }, { scroll: true });
    onDone?.();
    // Media blocks: choose the file right away.
    if (node.type === "image" || node.type === "video" || node.type === "lottie") {
      ed.openMedia(node.type, (url) => ed.update((c) => patchProps(c, id, { src: url })));
    }
  };

  if (!ed.pageEditable) return <AutoPageNotice />;

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-3 border-b border-zinc-100 space-y-2 shrink-0">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "blocks", label: "Éléments" },
            { value: "sections", label: "Sections toutes prêtes" },
          ]}
        />
        <p className="text-[11px] text-zinc-500">
          {tab === "blocks" ? (
            <>
              Sera ajouté <b>{where}</b>. Sélectionnez d&apos;abord un endroit sur la page pour choisir où.
            </>
          ) : (
            <>Une section complète, ajoutée {sel ? "après la section sélectionnée" : "à la fin de la page"}.</>
          )}
        </p>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {tab === "blocks" ? (
          <div className="grid grid-cols-3 gap-2">
            {BLOCKS.map((b) => (
              <button
                key={b.key}
                type="button"
                onClick={() => add(b.make)}
                className="aspect-square rounded-xl border border-zinc-200 hover:border-rose-300 hover:bg-rose-50/50 flex flex-col items-center justify-center gap-1.5 p-1 text-center"
              >
                <span className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                  <EdIcon name={b.icon} size={18} />
                </span>
                <span className="text-[11px] leading-tight font-medium text-zinc-700">{b.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {SECTIONS.map((sct) => (
              <button
                key={sct.key}
                type="button"
                onClick={() => add(sct.make)}
                className="w-full rounded-xl border border-zinc-200 hover:border-rose-300 hover:bg-rose-50/50 flex items-center gap-3 p-3 text-left"
              >
                <span className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <EdIcon name={sct.icon} size={19} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-zinc-800">{sct.label}</span>
                  {sct.description && <span className="block text-[12px] text-zinc-500">{sct.description}</span>}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Layers (structure tree with drag & drop)
// ---------------------------------------------------------------------------

type DropTarget = { zone: Zone; parentId: string | null; index: number; rowId: string; mode: "before" | "after" | "inside" };

function canDropInto(node: Node) {
  return isContainerType(node.type) && node.type !== "slider";
}

/** Blocks that need a section around them at the top level of a page. */
const LOOSE = new Set<Node["type"]>(["heading", "text", "image", "video", "lottie", "button", "icon", "spacer", "divider", "accordion"]);

function stripLocked(list: Node[]): Node[] {
  return list.filter((n) => !n.locked).map((n) => (n.children ? { ...n, children: stripLocked(n.children) } : n));
}

export function LayersPanel({ onPick }: { onPick?: () => void }) {
  const ed = useEditor();
  const page = ed.content.pages[ed.pageKey];
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [drag, setDrag] = useState<{ id: string; target: DropTarget | null } | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const selectedId = ed.selected?.kind === "node" ? ed.selected.id : null;
  const selectedPath = new Set(selectedId ? findNode(ed.content, selectedId)?.path.map((n) => n.id) ?? [] : []);

  const computeTarget = (clientY: number, dragId: string): DropTarget | null => {
    const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-layer-row]") ?? []);
    for (const row of rows) {
      const r = row.getBoundingClientRect();
      if (clientY < r.top || clientY > r.bottom) continue;
      const id = row.dataset.layerRow!;
      if (id === dragId) return null;
      const f = findNode(ed.content, id);
      if (!f) return null;
      const dragged = findNode(ed.content, dragId);
      if (!dragged || f.path.some((n) => n.id === dragId)) return null;
      const rel = (clientY - r.top) / r.height;
      const zone = f.zone;
      if (canDropInto(f.node) && rel > 0.3 && rel < 0.7) {
        return { zone, parentId: f.node.id, index: f.node.children?.length ?? 0, rowId: id, mode: "inside" };
      }
      const before = rel <= 0.5;
      return { zone, parentId: f.parent?.id ?? null, index: f.index + (before ? 0 : 1), rowId: id, mode: before ? "before" : "after" };
    }
    return null;
  };

  const startDrag = (e: React.PointerEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    const node = findNode(ed.content, id);
    if (!node) return;
    setDrag({ id, target: null });
    const onMove = (ev: PointerEvent) => {
      const list = listRef.current;
      if (list) {
        const r = list.getBoundingClientRect();
        if (ev.clientY < r.top + 30) list.scrollTop -= 8;
        else if (ev.clientY > r.bottom - 30) list.scrollTop += 8;
      }
      setDrag({ id, target: computeTarget(ev.clientY, id) });
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const target = computeTarget(ev.clientY, id);
      setDrag(null);
      if (!target) return;
      const f = findNode(ed.content, id);
      if (!f) return;
      // The main catalog stays on the home page.
      if (hasLocked(f.node) && (target.zone.kind !== "page" || target.zone.page !== "home")) {
        ed.toast("Le catalogue principal doit rester sur la page d'accueil.", "error");
        return;
      }
      ed.update((c) => {
        let next = moveNode(c, id, target);
        const moved = findNode(next, id);
        if (moved) {
          const intoCanvas = moved.parent?.type === "canvas";
          if (intoCanvas && !moved.node.pos) next = patchNode(next, id, { pos: canvasPosFor(moved.node) });
          if (!intoCanvas && (moved.node.pos || moved.node.mpos)) next = patchNode(next, id, { pos: undefined, mpos: undefined });
          // A small block dropped between the sections gets its own section.
          if (!moved.parent && LOOSE.has(moved.node.type)) next = updateNodeIn(next, id, (n) => asSection(n));
        }
        return next;
      });
      ed.select({ kind: "node", id }, { scroll: true });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const renderRows = (list: Node[], depth: number): React.ReactNode =>
    list.map((n) => {
      const kids = n.children ?? [];
      const isOpen = !collapsed[n.id] || selectedPath.has(n.id);
      const hidden = !!n.style?.hidden || !!n.mobile?.hidden;
      const t = drag?.target?.rowId === n.id ? drag.target.mode : null;
      return (
        <div key={n.id}>
          <div
            data-layer-row={n.id}
            onClick={() => {
              ed.select({ kind: "node", id: n.id }, { scroll: true });
              onPick?.();
            }}
            onMouseEnter={() => ed.hover({ kind: "node", id: n.id })}
            onMouseLeave={() => ed.hover(null)}
            className={`relative flex items-center gap-1 h-10 pr-1 rounded-lg cursor-pointer select-none ${
              selectedId === n.id ? "bg-rose-100 text-rose-800" : "hover:bg-zinc-100 text-zinc-700"
            } ${drag?.id === n.id ? "opacity-40" : ""} ${t === "inside" ? "ring-2 ring-rose-400" : ""}`}
            style={{ paddingLeft: 4 + depth * 14 }}
          >
            {t === "before" && <span className="absolute left-2 right-2 -top-px h-0.5 bg-rose-500 rounded" />}
            {t === "after" && <span className="absolute left-2 right-2 -bottom-px h-0.5 bg-rose-500 rounded" />}
            {kids.length > 0 ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCollapsed((c) => ({ ...c, [n.id]: isOpen }));
                }}
                className="w-6 h-6 flex items-center justify-center text-zinc-400 hover:text-zinc-700 shrink-0"
              >
                {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            ) : (
              <span className="w-6 shrink-0" />
            )}
            <EdIcon name={TYPE_ICONS[n.type]} size={15} className="shrink-0 opacity-70" />
            <span className="flex-1 min-w-0 truncate text-[13px]">{nodeLabel(n, TYPE_NAMES)}</span>
            {hidden && <EyeOff size={13} className="text-zinc-400 shrink-0" aria-label="Masqué" />}
            {n.locked && <Lock size={12} className="text-zinc-400 shrink-0" aria-label="Verrouillé" />}
            <span
              onPointerDown={(e) => startDrag(e, n.id)}
              onClick={(e) => e.stopPropagation()}
              className="w-7 h-8 flex items-center justify-center text-zinc-300 hover:text-zinc-600 cursor-grab touch-none shrink-0"
              title="Glisser pour déplacer"
            >
              <GripVertical size={15} />
            </span>
          </div>
          {kids.length > 0 && isOpen && renderRows(kids, depth + 1)}
        </div>
      );
    });

  if (!ed.pageEditable) return <AutoPageNotice />;

  return (
    <div ref={listRef} className="h-full overflow-y-auto p-2">
      <p className="px-2 pt-1 pb-2 text-[11px] text-zinc-500 leading-snug">
        Toute la page, de haut en bas. Cliquez pour sélectionner, faites glisser avec <GripVertical size={11} className="inline" /> pour déplacer.
      </p>
      <p className="px-2 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">{page?.title || "Page"}</p>
      {page && renderRows(page.sections, 0)}
      {page && page.sections.length === 0 && <p className="px-3 py-4 text-sm text-zinc-400">Page vide.</p>}
      <p className="px-2 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Pied de page (toutes les pages)</p>
      {renderRows(ed.content.footer, 0)}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

/** Name shown to the editor for a page ("Accueil" for the home page). */
export function pageName(key: string, page: PageDoc | undefined) {
  if (key === "home") return "Accueil";
  return page?.title?.split(" — ")[0] || key;
}

function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function PagesPanel() {
  const ed = useEditor();
  const keys = pageKeys(ed.content);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const slug = slugify(title);
  const slugError = !slug ? "" : RESERVED_SLUGS.includes(slug) || ed.content.pages[slug] ? "Ce nom est déjà pris" : "";
  const current = ed.content.pages[ed.pageKey];

  const setPage = (key: string, patch: Partial<PageDoc>) =>
    ed.update((c: SiteContent) => ({ ...c, pages: { ...c.pages, [key]: { ...c.pages[key], ...patch } } }), `page:${key}:${Object.keys(patch).join(",")}`);

  const create = () => {
    if (!slug || slugError) return;
    const starter: PageDoc = {
      title: `${title} — ${ed.content.settings.siteName}`,
      header: "main",
      footer: true,
      sections: cloneWithNewIds([
        {
          id: "x",
          type: "section",
          name: "Section",
          props: { contentWidth: 1100 },
          style: { padding: { top: 64, right: 24, bottom: 64, left: 24 }, direction: "column", alignItems: "center", gap: 16 },
          mobile: { padding: { top: 40, right: 16, bottom: 40, left: 16 } },
          children: [headingBlock(title), textBlock()],
        },
      ]),
    };
    ed.update((c) => ({ ...c, pages: { ...c.pages, [slug]: starter } }));
    setTitle("");
    setCreating(false);
    ed.goToPage(slug);
  };

  const duplicatePage = (key: string) => {
    let n = 2;
    while (ed.content.pages[`${key}-${n}`]) n++;
    const newKey = `${key === "home" ? "accueil" : key}-${n}`;
    const src = ed.content.pages[key];
    ed.update((c) => ({
      ...c,
      pages: { ...c.pages, [newKey]: { ...structuredClone(src), title: `${src.title} (copie)`, system: false, sections: stripLocked(cloneWithNewIds(src.sections)) } },
    }));
    ed.goToPage(newKey);
  };

  const deletePage = (key: string) => {
    if (!confirm(`Supprimer la page « ${ed.content.pages[key]?.title} » ?`)) return;
    if (ed.pageKey === key) ed.goToPage("home");
    ed.update((c) => {
      const pages = { ...c.pages };
      delete pages[key];
      return { ...c, pages };
    });
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-3 space-y-1.5">
        {keys.map((k) => {
          const pg = ed.content.pages[k];
          return (
            <div
              key={k}
              className={`flex items-center gap-2 rounded-xl border p-2 ${k === ed.pageKey ? "border-rose-300 bg-rose-50" : "border-zinc-200 hover:bg-zinc-50"}`}
            >
              <button type="button" onClick={() => ed.goToPage(k)} className="flex-1 min-w-0 flex items-center gap-2 text-left">
                <span className="w-8 h-8 rounded-lg bg-white border border-zinc-200 flex items-center justify-center text-zinc-500 shrink-0">
                  {k === "home" ? <Home size={15} /> : <FileText size={15} />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-zinc-800 truncate">{pageName(k, pg)}</span>
                  <span className="block text-[11px] text-zinc-400 truncate">{pagePath(k)}</span>
                </span>
              </button>
              <button type="button" onClick={() => duplicatePage(k)} className="w-8 h-8 rounded-lg text-zinc-400 hover:text-zinc-800 hover:bg-white flex items-center justify-center" title="Dupliquer">
                <Copy size={14} />
              </button>
              {!pg.system && (
                <button type="button" onClick={() => deletePage(k)} className="w-8 h-8 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-white flex items-center justify-center" title="Supprimer">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          );
        })}
        {creating ? (
          <div className="rounded-xl border border-rose-200 p-3 space-y-2 bg-white">
            <Field label="Nom de la nouvelle page">
              <TextInput value={title} onChange={setTitle} placeholder="Ex. : Promotions de Noël" />
            </Field>
            {slug && <p className={`text-[11px] ${slugError ? "text-red-600" : "text-zinc-500"}`}>{slugError || `Adresse : ${pagePath(slug)}`}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={create} disabled={!slug || !!slugError} className="flex-1 h-9 rounded-lg bg-rose-600 text-white text-sm font-semibold disabled:opacity-40">
                Créer la page
              </button>
              <button type="button" onClick={() => setCreating(false)} className="h-9 px-3 rounded-lg border border-zinc-200 text-sm text-zinc-600">
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setCreating(true)} className="w-full h-10 rounded-xl border border-dashed border-zinc-300 text-sm text-zinc-600 hover:bg-zinc-50 flex items-center justify-center gap-1.5">
            <Plus size={15} /> Nouvelle page
          </button>
        )}
      </div>

      {current && (
        <div className="border-t border-zinc-100">
          <Group title={`Réglages de la page « ${pageName(ed.pageKey, current)} »`}>
            <Field label="Titre (onglet du navigateur et Google)">
              <TextInput value={current.title} onChange={(v) => setPage(ed.pageKey, { title: v })} />
            </Field>
            <Field label="Description pour Google">
              <TextInput value={current.description ?? ""} onChange={(v) => setPage(ed.pageKey, { description: v || undefined })} multiline rows={2} />
            </Field>
            {ed.pageKey !== "home" && (
              <Field label="En-tête de la page">
                <Segmented
                  value={current.header}
                  onChange={(v) => setPage(ed.pageKey, { header: v })}
                  options={[
                    { value: "main", label: "Complet" },
                    { value: "simple", label: "Simple" },
                    { value: "none", label: "Aucun" },
                  ]}
                />
              </Field>
            )}
            <Toggle checked={current.footer} onChange={(v) => setPage(ed.pageKey, { footer: v })} label="Afficher le pied de page" />
            <Field label="Couleur de fond de la page">
              <ColorInput value={current.background} onChange={(v) => setPage(ed.pageKey, { background: v })} />
            </Field>
            {ed.pageKey !== "home" && (
              <p className="text-[11px] text-zinc-400 leading-snug">
                Pour mettre un lien vers cette page : bouton ou menu → Lien → « Une page du site ».
              </p>
            )}
          </Group>
        </div>
      )}
    </div>
  );
}

