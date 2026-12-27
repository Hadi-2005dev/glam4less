"use client";

// Runs inside the editor's preview frame: highlights what is under the
// pointer, selects on click, edits text in place, moves and resizes elements.
// Every change is sent to the editor window, which owns the content.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bold,
  Check,
  Copy,
  CornerLeftUp,
  Italic,
  Link2,
  Pencil,
  Plus,
  RemoveFormatting,
  Strikethrough,
  Trash2,
  Underline,
} from "lucide-react";
import type { EditTarget, FreePos, Node } from "@/lib/site/types";
import type { Device, NodeAction } from "@/lib/site/bridge";
import { parseTargetKey, targetKey } from "@/lib/site/bridge";
import { compactRich, domToRuns } from "@/lib/site/richtext";
import { bumpRevision } from "@/lib/site/revision";
import { findNode } from "@/lib/site/tree";
import { useSite } from "./SiteProvider";

const TYPE_LABELS: Record<string, string> = {
  section: "Section",
  container: "Boîte",
  canvas: "Composition libre",
  slider: "Carrousel",
  heading: "Titre",
  text: "Texte",
  image: "Image",
  video: "Vidéo",
  lottie: "Animation",
  button: "Bouton",
  icon: "Icône",
  spacer: "Espace",
  divider: "Séparateur",
  accordion: "Questions",
  products: "Produits",
  brands: "Marques",
};

const RESIZABLE = new Set(["image", "video", "lottie", "container", "button", "text", "heading", "divider", "icon", "accordion"]);

type Rect = { top: number; left: number; width: number; height: number };

function rectOf(el: Element | null): Rect | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}

function sameRect(a: Rect | null, b: Rect | null) {
  if (!a || !b) return a === b;
  return Math.abs(a.top - b.top) < 0.5 && Math.abs(a.left - b.left) < 0.5 && Math.abs(a.width - b.width) < 0.5 && Math.abs(a.height - b.height) < 0.5;
}

function hitFromElement(el: Element | null): { target: EditTarget; el: HTMLElement } | null {
  const hit = el?.closest?.("[data-node-id],[data-g4l-target]") as HTMLElement | null;
  if (!hit) return null;
  if (hit.dataset.nodeId) return { target: { kind: "node", id: hit.dataset.nodeId }, el: hit };
  const t = parseTargetKey(hit.dataset.g4lTarget);
  return t ? { target: t, el: hit } : null;
}

function findElement(target: EditTarget | null): HTMLElement | null {
  if (!target) return null;
  const sel =
    target.kind === "node"
      ? `[data-node-id="${CSS.escape(target.id)}"]`
      : `[data-g4l-target="${CSS.escape(targetKey(target))}"]`;
  const all = Array.from(document.querySelectorAll<HTMLElement>(sel));
  return all.find((e) => rectOf(e)) ?? all[0] ?? null;
}

function labelFor(target: EditTarget, el: HTMLElement | null, content: ReturnType<typeof useSite>["content"]) {
  if (target.kind === "node") {
    const f = findNode(content, target.id);
    if (f?.node.name) return f.node.name;
    return TYPE_LABELS[f?.node.type ?? el?.dataset.nodeType ?? ""] ?? "Élément";
  }
  return el?.dataset.g4lLabel ?? "Élément";
}

type EditingState = { el: HTMLElement; target: EditTarget; plain: boolean; before: string };

type Drag =
  | {
      kind: "move";
      id: string;
      el: HTMLElement;
      area: HTMLElement;
      sx: number;
      sy: number;
      x0: number;
      y0: number;
      w0: number;
      h0?: number;
      moved: boolean;
    }
  | { kind: "resize-free"; id: string; el: HTMLElement; area: HTMLElement; sx: number; sy: number; pos: FreePos; moved: boolean }
  | { kind: "resize-width"; id: string; el: HTMLElement; sx: number; w0: number; parentW: number; moved: boolean }
  | { kind: "resize-height"; id: string; el: HTMLElement; sy: number; h0: number; moved: boolean };

/** The main catalog (or a block holding it) cannot be deleted. */
function hasLocked(n: Node): boolean {
  return !!n.locked || !!n.children?.some(hasLocked);
}

export function EditOverlay({
  editing,
  selected,
  hovered,
  scrollSignal,
  device,
}: {
  editing: boolean;
  selected: EditTarget | null;
  hovered: EditTarget | null;
  scrollSignal: number;
  device: Device;
}) {
  const { content, postToEditor } = useSite();
  const [sel, setSel] = useState<EditTarget | null>(selected);
  const [hoverLocal, setHoverLocal] = useState<EditTarget | null>(null);
  const [selRect, setSelRect] = useState<Rect | null>(null);
  const [hoverRect, setHoverRect] = useState<Rect | null>(null);
  const [textEditing, setTextEditing] = useState<EditingState | null>(null);
  const [guide, setGuide] = useState<{ x: boolean; rect: Rect } | null>(null);
  const editingRef = useRef<EditingState | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const savedRange = useRef<Range | null>(null);
  const tempStyled = useRef<HTMLElement[]>([]);
  const contentRef = useRef(content);
  contentRef.current = content;
  const selRef = useRef(sel);
  selRef.current = sel;

  useEffect(() => setSel(selected), [selected]);

  // Clear temporary drag styles once the new content has been rendered.
  useEffect(() => {
    tempStyled.current.forEach((el) => {
      el.style.translate = "";
      el.style.width = "";
      el.style.maxWidth = "";
      el.style.height = "";
    });
    tempStyled.current = [];
  }, [content]);

  useEffect(() => {
    document.documentElement.classList.toggle("g4l-editing", editing);
    return () => document.documentElement.classList.remove("g4l-editing");
  }, [editing]);

  const select = useCallback(
    (t: EditTarget | null) => {
      setSel(t);
      postToEditor({ type: "g4l:select", target: t });
    },
    [postToEditor]
  );

  // ---- text editing --------------------------------------------------------
  const finishEditing = useCallback(
    (cancel = false) => {
      const st = editingRef.current;
      if (!st) return;
      editingRef.current = null;
      setTextEditing(null);
      const { el, target, plain, before } = st;
      el.removeAttribute("contenteditable");
      const revKey = target.kind === "node" ? target.id : targetKey(target);
      const now = el.innerHTML;
      if (cancel || now === before) {
        bumpRevision(revKey); // re-render from content (DOM may have been touched)
        return;
      }
      const value = plain ? (el.innerText || el.textContent || "").replace(/\n+$/, "") : compactRich(domToRuns(el));
      postToEditor({ type: "g4l:text", target, value });
    },
    [postToEditor]
  );

  const startEditing = useCallback(
    (hitEl: HTMLElement, target: EditTarget, point?: { x: number; y: number }) => {
      const el = (hitEl.matches("[data-edit-text]") ? hitEl : hitEl.querySelector("[data-edit-text]")) as HTMLElement | null;
      if (!el) return false;
      finishEditing();
      const plain =
        el.dataset.editPlain === "1" ||
        (target.kind === "node" ? hitEl.dataset.nodeType === "button" : el.dataset.editRich !== "1");
      try {
        el.contentEditable = plain ? "plaintext-only" : "true";
        if (plain && el.contentEditable !== "plaintext-only") el.contentEditable = "true";
      } catch {
        el.contentEditable = "true";
      }
      el.spellcheck = true;
      const st: EditingState = { el, target, plain, before: el.innerHTML };
      editingRef.current = st;
      setTextEditing(st);
      el.focus();
      const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: globalThis.Node; offset: number } | null };
      const selection = window.getSelection();
      if (point && selection) {
        let range: Range | null = null;
        if (document.caretRangeFromPoint) range = document.caretRangeFromPoint(point.x, point.y);
        else if (doc.caretPositionFromPoint) {
          const pos = doc.caretPositionFromPoint(point.x, point.y);
          if (pos) {
            range = document.createRange();
            range.setStart(pos.offsetNode, pos.offset);
          }
        }
        if (range && el.contains(range.startContainer)) {
          selection.removeAllRanges();
          selection.addRange(range);
        }
      } else if (selection) {
        const range = document.createRange();
        range.selectNodeContents(el);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      return true;
    },
    [finishEditing]
  );

  useEffect(() => {
    if (!textEditing) return;
    const { el, plain } = textEditing;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        finishEditing(true);
      } else if (e.key === "Enter" && (plain || e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        finishEditing();
      }
      e.stopPropagation();
    };
    const onPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      const text = e.clipboardData?.getData("text/plain") ?? "";
      document.execCommand("insertText", false, text);
    };
    const onBlur = (e: FocusEvent) => {
      const next = e.relatedTarget as HTMLElement | null;
      if (next?.closest(".g4l-ov-ui")) return;
      finishEditing();
    };
    const onSelChange = () => {
      const s = window.getSelection();
      if (s && s.rangeCount && el.contains(s.anchorNode)) savedRange.current = s.getRangeAt(0).cloneRange();
    };
    el.addEventListener("keydown", onKey);
    el.addEventListener("paste", onPaste);
    el.addEventListener("blur", onBlur);
    document.addEventListener("selectionchange", onSelChange);
    return () => {
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("paste", onPaste);
      el.removeEventListener("blur", onBlur);
      document.removeEventListener("selectionchange", onSelChange);
    };
  }, [textEditing, finishEditing]);

  useEffect(() => {
    if (!editing) finishEditing();
  }, [editing, finishEditing]);

  const format = (cmd: string, value?: string) => {
    const st = editingRef.current;
    if (!st) return;
    st.el.focus();
    if (savedRange.current) {
      const s = window.getSelection();
      s?.removeAllRanges();
      s?.addRange(savedRange.current);
    }
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand(cmd, false, value);
  };

  // ---- pointer + keyboard -------------------------------------------------
  const postPos = useCallback(
    (id: string, pos: FreePos) => {
      const r = (n: number) => Math.round(n * 10) / 10;
      postToEditor({
        type: "g4l:pos",
        id,
        pos: { x: r(pos.x), y: r(pos.y), w: r(Math.max(2, pos.w)), ...(pos.h !== undefined ? { h: r(Math.max(2, pos.h)) } : {}) },
        mobile: device === "mobile",
      });
    },
    [device, postToEditor]
  );

  const currentPos = useCallback(
    (id: string, el: HTMLElement, area: HTMLElement): FreePos => {
      const a = area.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const node = findNode(contentRef.current, id)?.node;
      const stored = device === "mobile" ? node?.mpos ?? node?.pos : node?.pos;
      return {
        x: ((r.left - a.left) / a.width) * 100,
        y: ((r.top - a.top) / a.height) * 100,
        w: (r.width / a.width) * 100,
        ...(stored?.h !== undefined ? { h: (r.height / a.height) * 100 } : {}),
      };
    },
    [device]
  );

  useEffect(() => {
    if (!editing) {
      setHoverLocal(null);
      return;
    }
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest(".g4l-ov-ui")) return;
      if (editingRef.current?.el.contains(t)) return;
      e.preventDefault();
      e.stopPropagation();
      const hit = hitFromElement(t);
      if (editingRef.current) finishEditing();
      select(hit?.target ?? null);
    };
    const onDbl = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest(".g4l-ov-ui") || editingRef.current?.el.contains(t)) return;
      const hit = hitFromElement(t);
      if (!hit) return;
      e.preventDefault();
      e.stopPropagation();
      select(hit.target);
      startEditing(hit.el, hit.target, { x: e.clientX, y: e.clientY });
    };
    const onMove = (e: PointerEvent) => {
      if (dragRef.current) return;
      const t = e.target as HTMLElement;
      if (t.closest?.(".g4l-ov-ui")) return;
      const hit = hitFromElement(t);
      setHoverLocal((prev) => (targetKey(prev) === targetKey(hit?.target) ? prev : hit?.target ?? null));
    };
    const onLeave = () => setHoverLocal(null);
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const t = e.target as HTMLElement;
      if (t.closest(".g4l-ov-ui") || editingRef.current) return;
      const hit = hitFromElement(t);
      if (!hit || hit.target.kind !== "node") return;
      const area = hit.el.parentElement;
      if (!area?.matches("[data-canvas]")) return;
      e.preventDefault();
      select(hit.target);
      const p = currentPos(hit.target.id, hit.el, area);
      dragRef.current = { kind: "move", id: hit.target.id, el: hit.el, area, sx: e.clientX, sy: e.clientY, x0: p.x, y0: p.y, w0: p.w, h0: p.h, moved: false };
    };
    const onKey = (e: KeyboardEvent) => {
      if (editingRef.current) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const ctrl = e.ctrlKey || e.metaKey;
      const cur = selRef.current;
      if (ctrl && ["z", "y", "s", "d"].includes(e.key.toLowerCase())) {
        e.preventDefault();
        postToEditor({ type: "g4l:key", key: e.key.toLowerCase(), ctrl: true, shift: e.shiftKey });
        return;
      }
      if (!cur || cur.kind !== "node") return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        postToEditor({ type: "g4l:action", id: cur.id, action: "delete" });
      } else if (e.key === "Escape") {
        e.preventDefault();
        postToEditor({ type: "g4l:action", id: cur.id, action: "parent" });
      } else if (e.key.startsWith("Arrow")) {
        const el = findElement(cur);
        const area = el?.parentElement;
        if (!el || !area?.matches("[data-canvas]")) return;
        e.preventDefault();
        const step = e.shiftKey ? 2 : 0.5;
        const p = currentPos(cur.id, el, area);
        if (e.key === "ArrowLeft") p.x -= step;
        if (e.key === "ArrowRight") p.x += step;
        if (e.key === "ArrowUp") p.y -= step;
        if (e.key === "ArrowDown") p.y += step;
        postPos(cur.id, p);
      }
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("dblclick", onDbl, true);
    document.addEventListener("pointermove", onMove, true);
    document.addEventListener("pointerdown", onDown, true);
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("dblclick", onDbl, true);
      document.removeEventListener("pointermove", onMove, true);
      document.removeEventListener("pointerdown", onDown, true);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("keydown", onKey);
    };
  }, [editing, select, startEditing, finishEditing, currentPos, postPos, postToEditor]);

  // Drag / resize tracking
  useEffect(() => {
    if (!editing) return;
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      if (d.kind === "move" || d.kind === "resize-free") {
        const dx = e.clientX - d.sx;
        const dy = e.clientY - d.sy;
        if (!d.moved && Math.hypot(dx, dy) < 3) return;
        d.moved = true;
        const a = d.area.getBoundingClientRect();
        if (d.kind === "move") {
          let ddx = dx;
          const centerPct = d.x0 + d.w0 / 2 + (dx / a.width) * 100;
          const snap = Math.abs(centerPct - 50) < 1.2;
          if (snap) ddx = ((50 - d.w0 / 2 - d.x0) / 100) * a.width;
          d.el.style.translate = `${ddx}px ${dy}px`;
          setGuide(snap ? { x: true, rect: { top: a.top, left: a.left + a.width / 2, width: 1, height: a.height } } : null);
        } else {
          const w = Math.max(2, d.pos.w + (dx / a.width) * 100);
          d.el.style.width = `${w}%`;
          if (d.pos.h !== undefined) d.el.style.height = `${Math.max(2, d.pos.h + (dy / a.height) * 100)}%`;
        }
      } else if (d.kind === "resize-width") {
        const dx = e.clientX - d.sx;
        if (!d.moved && Math.abs(dx) < 2) return;
        d.moved = true;
        const pct = Math.max(5, Math.min(100, ((d.w0 + dx) / d.parentW) * 100));
        d.el.style.maxWidth = "none";
        d.el.style.width = `${pct}%`;
      } else if (d.kind === "resize-height") {
        const dy = e.clientY - d.sy;
        if (!d.moved && Math.abs(dy) < 2) return;
        d.moved = true;
        d.el.style.height = `${Math.max(4, d.h0 + dy)}px`;
      }
    };
    const onUp = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      dragRef.current = null;
      setGuide(null);
      if (!d.moved) return;
      tempStyled.current.push(d.el);
      if (d.kind === "move") {
        const a = d.area.getBoundingClientRect();
        let x = d.x0 + ((e.clientX - d.sx) / a.width) * 100;
        const y = d.y0 + ((e.clientY - d.sy) / a.height) * 100;
        if (Math.abs(x + d.w0 / 2 - 50) < 1.2) x = 50 - d.w0 / 2;
        postPos(d.id, { x, y, w: d.w0, ...(d.h0 !== undefined ? { h: d.h0 } : {}) });
      } else if (d.kind === "resize-free") {
        const a = d.area.getBoundingClientRect();
        const w = d.pos.w + ((e.clientX - d.sx) / a.width) * 100;
        const h = d.pos.h !== undefined ? d.pos.h + ((e.clientY - d.sy) / a.height) * 100 : undefined;
        postPos(d.id, { ...d.pos, w, ...(h !== undefined ? { h } : {}) });
      } else if (d.kind === "resize-width") {
        const pct = Math.max(5, Math.min(100, ((d.w0 + (e.clientX - d.sx)) / d.parentW) * 100));
        postToEditor({ type: "g4l:style", id: d.id, patch: { width: `${Math.round(pct)}%`, maxWidth: "none" }, mobile: device === "mobile" });
      } else if (d.kind === "resize-height") {
        const h = Math.max(4, d.h0 + (e.clientY - d.sy));
        postToEditor({ type: "g4l:style", id: d.id, patch: { height: `${Math.round(h)}px` }, mobile: device === "mobile" });
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [editing, device, postPos, postToEditor]);

  // Follow elements while the page scrolls / animates.
  const hoverTarget = hovered ?? hoverLocal;
  useEffect(() => {
    let raf = 0;
    let lastSel: Rect | null = null;
    let lastHover: Rect | null = null;
    const tick = () => {
      const s = editing || sel ? rectOf(findElement(sel)) : null;
      const h = editing && targetKey(hoverTarget) !== targetKey(sel) ? rectOf(findElement(hoverTarget)) : null;
      if (!sameRect(s, lastSel)) setSelRect((lastSel = s));
      if (!sameRect(h, lastHover)) setHoverRect((lastHover = h));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sel, hoverTarget, editing]);

  useEffect(() => {
    if (!scrollSignal) return;
    const el = findElement(selected);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [scrollSignal, selected]);

  if (!editing) return null;

  const selEl = findElement(sel);
  const selNode: Node | undefined = sel?.kind === "node" ? findNode(content, sel.id)?.node : undefined;
  const inCanvas = !!selEl?.parentElement?.matches("[data-canvas]");
  const hasText = !!selEl && (selEl.matches("[data-edit-text]") || !!selEl.querySelector("[data-edit-text]"));
  const action = (a: NodeAction) => sel?.kind === "node" && postToEditor({ type: "g4l:action", id: sel.id, action: a });

  const startResize = (kind: "free" | "width" | "height", e: React.PointerEvent) => {
    if (!selEl || sel?.kind !== "node") return;
    e.preventDefault();
    e.stopPropagation();
    if (kind === "free") {
      const area = selEl.parentElement as HTMLElement;
      dragRef.current = { kind: "resize-free", id: sel.id, el: selEl, area, sx: e.clientX, sy: e.clientY, pos: currentPos(sel.id, selEl, area), moved: false };
    } else if (kind === "width") {
      const parent = selEl.parentElement as HTMLElement;
      const cs = getComputedStyle(parent);
      const parentW = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      dragRef.current = { kind: "resize-width", id: sel.id, el: selEl, sx: e.clientX, w0: selEl.getBoundingClientRect().width, parentW, moved: false };
    } else {
      dragRef.current = { kind: "resize-height", id: sel.id, el: selEl, sy: e.clientY, h0: selEl.getBoundingClientRect().height, moved: false };
    }
  };

  const toolbarTop = selRect ? (selRect.top > 44 ? selRect.top - 38 : Math.min(selRect.top + selRect.height + 6, window.innerHeight - 40)) : 0;
  const toolbarLeft = selRect ? Math.max(4, Math.min(selRect.left, window.innerWidth - 300)) : 0;

  return (
    <div className="g4l-ov" aria-hidden>
      {hoverRect && hoverTarget && (
        <div className="g4l-ov-box g4l-ov-hover" style={{ top: hoverRect.top, left: hoverRect.left, width: hoverRect.width, height: hoverRect.height }}>
          <span className="g4l-ov-tag">{labelFor(hoverTarget, findElement(hoverTarget), content)}</span>
        </div>
      )}
      {guide && <div className="g4l-ov-guide" style={{ top: guide.rect.top, left: guide.rect.left, height: guide.rect.height }} />}
      {selRect && sel && (
        <>
          <div
            className={`g4l-ov-box g4l-ov-selected${textEditing ? " g4l-ov-texting" : ""}`}
            style={{ top: selRect.top, left: selRect.left, width: selRect.width, height: selRect.height }}
          >
            {!textEditing && sel.kind === "node" && inCanvas && (
              <span className="g4l-ov-ui g4l-ov-handle g4l-ov-handle-corner" onPointerDown={(e) => startResize("free", e)} title="Redimensionner" />
            )}
            {!textEditing && sel.kind === "node" && !inCanvas && selNode && RESIZABLE.has(selNode.type) && (
              <span className="g4l-ov-ui g4l-ov-handle g4l-ov-handle-right" onPointerDown={(e) => startResize("width", e)} title="Changer la largeur" />
            )}
            {!textEditing && sel.kind === "node" && selNode?.type === "spacer" && (
              <span className="g4l-ov-ui g4l-ov-handle g4l-ov-handle-bottom" onPointerDown={(e) => startResize("height", e)} title="Changer la hauteur" />
            )}
          </div>

          {textEditing && !textEditing.plain ? (
            <div className="g4l-ov-ui g4l-ov-toolbar" style={{ top: toolbarTop, left: toolbarLeft }} onMouseDown={(e) => e.preventDefault()}>
              <button type="button" title="Gras" onClick={() => format("bold")}><Bold size={15} /></button>
              <button type="button" title="Italique" onClick={() => format("italic")}><Italic size={15} /></button>
              <button type="button" title="Souligné" onClick={() => format("underline")}><Underline size={15} /></button>
              <button type="button" title="Barré" onClick={() => format("strikeThrough")}><Strikethrough size={15} /></button>
              <label title="Couleur du texte sélectionné" className="g4l-ov-color">
                <span style={{ background: "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)" }} />
                <input type="color" onInput={(e) => format("foreColor", (e.target as HTMLInputElement).value)} />
              </label>
              <button
                type="button"
                title="Lien"
                onClick={() => {
                  const url = window.prompt("Adresse du lien (https://...)");
                  if (url) format("createLink", url);
                }}
              >
                <Link2 size={15} />
              </button>
              <button type="button" title="Enlever la mise en forme" onClick={() => (format("removeFormat"), format("unlink"))}><RemoveFormatting size={15} /></button>
              <button type="button" className="g4l-ov-ok" title="Terminer" onClick={() => finishEditing()}><Check size={15} /> OK</button>
            </div>
          ) : textEditing ? (
            <div className="g4l-ov-ui g4l-ov-toolbar" style={{ top: toolbarTop, left: toolbarLeft }} onMouseDown={(e) => e.preventDefault()}>
              <span className="g4l-ov-name">Entrée pour valider</span>
              <button type="button" className="g4l-ov-ok" onClick={() => finishEditing()}><Check size={15} /> OK</button>
            </div>
          ) : (
            <div className="g4l-ov-ui g4l-ov-toolbar" style={{ top: toolbarTop, left: toolbarLeft }}>
              <span className="g4l-ov-name">{labelFor(sel, selEl, content)}</span>
              {hasText && (
                <button type="button" title="Modifier le texte" onClick={() => selEl && startEditing(selEl, sel)}>
                  <Pencil size={15} />
                </button>
              )}
              {sel.kind === "node" && (
                <>
                  {!inCanvas && (
                    <>
                      <button type="button" title="Monter" onClick={() => action("up")}><ArrowUp size={15} /></button>
                      <button type="button" title="Descendre" onClick={() => action("down")}><ArrowDown size={15} /></button>
                    </>
                  )}
                  <button type="button" title="Ajouter un élément ici" onClick={() => action("add")}><Plus size={15} /></button>
                  <button type="button" title="Dupliquer" onClick={() => action("duplicate")}><Copy size={15} /></button>
                  <button type="button" title="Sélectionner le parent" onClick={() => action("parent")}><CornerLeftUp size={15} /></button>
                  {!(selNode && hasLocked(selNode)) && (
                    <button type="button" title="Supprimer" className="g4l-ov-danger" onClick={() => action("delete")}><Trash2 size={15} /></button>
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
