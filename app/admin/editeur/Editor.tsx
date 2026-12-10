"use client";

// The visual editor: the real site in a frame, panels around it. The draft is
// saved automatically; visitors only see it after "Publier".
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  CircleAlert,
  CloudOff,
  Ellipsis,
  ExternalLink,
  Eye,
  FileText,
  History,
  Layers,
  Loader2,
  Monitor,
  MousePointerClick,
  Palette,
  PanelTop,
  Pencil,
  Plus,
  Redo2,
  RefreshCw,
  Rocket,
  Settings2,
  Smartphone,
  Tablet,
  Type,
  Undo2,
  X,
  type LucideIcon,
} from "lucide-react";
import type { EditTarget, SiteContent } from "@/lib/site/types";
import { isFromPreview, targetKey, type Device, type NodeAction, type ToPreview } from "@/lib/site/bridge";
import { normalizeContent } from "@/lib/site/normalize";
import { defaultContent } from "@/lib/site/defaults";
import { findNode, pagePath } from "@/lib/site/tree";
import { TYPE_NAMES } from "@/lib/site/presets";
import { createClient } from "@/lib/supabase/client";
import { EditorContext, type EditorApi, type MediaKind, type PanelKey } from "./context";
import { applyText, deleteNode, duplicate, hasLocked, moveSibling, nodeLabel, patchStyle, setPos } from "./ops";
import { publishSite } from "./actions";
import { AddPanel, LayersPanel, PagesPanel, pageName } from "./panels";
import { HeaderPanel, HistoryPanel, SettingsPanel, TargetInspector, TextsPanel, ThemePanel, targetTitle } from "./site-panels";
import { NodeInspector } from "./Inspector";
import { MediaLibrary } from "./MediaLibrary";
import { ProductForm } from "../ProductForm";
import type { Product } from "../shared";

type SaveState = "idle" | "dirty" | "saving" | "saved" | "error" | "local";
type Toast = { id: number; msg: string; tone: "ok" | "error" };

const DEVICE_WIDTH: Record<Device, number> = { desktop: 1280, tablet: 820, mobile: 390 };
const BACKUP_KEY = "g4l-editor-backup-v1";
const SAVE_DELAY = 1200;
const UNDO_LIMIT = 80;

const PANELS: { key: PanelKey; label: string; title: string; icon: LucideIcon }[] = [
  { key: "add", label: "Ajouter", title: "Ajouter", icon: Plus },
  { key: "layers", label: "Structure", title: "Structure de la page", icon: Layers },
  { key: "pages", label: "Pages", title: "Pages du site", icon: FileText },
  { key: "theme", label: "Thème", title: "Couleurs et polices", icon: Palette },
  { key: "header", label: "En-tête", title: "En-tête et menu", icon: PanelTop },
  { key: "texts", label: "Textes", title: "Textes de la boutique", icon: Type },
  { key: "settings", label: "Réglages", title: "Réglages de la boutique", icon: Settings2 },
  { key: "history", label: "Historique", title: "Historique", icon: History },
];
const panelInfo = (k: PanelKey) => PANELS.find((p) => p.key === k)!;

type Backup = { at: number; content: SiteContent };

function readBackup(): Backup | null {
  try {
    const raw = localStorage.getItem(BACKUP_KEY);
    if (!raw) return null;
    const b = JSON.parse(raw) as Backup;
    return b && typeof b.at === "number" && b.content ? b : null;
  } catch {
    return null;
  }
}
function writeBackup(content: SiteContent) {
  try {
    localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: Date.now(), content }));
  } catch {
    // Storage full or disabled: the server copy is what matters.
  }
}
function clearBackup() {
  try {
    localStorage.removeItem(BACKUP_KEY);
  } catch {}
}

function isMissingTable(err: { code?: string; message?: string }) {
  return err.code === "42P01" || err.code === "PGRST205" || err.code === "PGRST202" || /site_content/.test(err.message ?? "");
}

function useMediaQuery(q: string) {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(q);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(q).matches,
    () => false
  );
}

export default function Editor() {
  const supabase = useMemo(() => createClient(), []);
  const wide = useMediaQuery("(min-width: 1024px)");

  // ---- content & history ----------------------------------------------------
  const [content, setContent] = useState<SiteContent | null>(null);
  const contentRef = useRef<SiteContent | null>(null);
  const undoRef = useRef<SiteContent[]>([]);
  const redoRef = useRef<SiteContent[]>([]);
  const lastEdit = useRef<{ key?: string; at: number }>({ at: 0 });
  const [hist, setHist] = useState({ undo: 0, redo: 0 });

  // ---- persistence ----------------------------------------------------------
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dbReady, setDbReady] = useState(true);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [publishedJson, setPublishedJson] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const pending = useRef(false);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const draftExists = useRef(false);
  const saveTimer = useRef<number | undefined>(undefined);
  const backupTimer = useRef<number | undefined>(undefined);
  const retryTimer = useRef<number | undefined>(undefined);
  const dbReadyRef = useRef(true);

  // ---- ui -------------------------------------------------------------------
  const [selected, setSelected] = useState<EditTarget | null>(null);
  const [device, setDeviceState] = useState<Device>(() =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop"
  );
  const [editing, setEditing] = useState(true);
  const [pageKey, setPageKey] = useState("home");
  const [pageEditable, setPageEditable] = useState(true);
  const [path, setPath] = useState("/");
  const [frameSrc, setFrameSrc] = useState("/");
  // Latest values for event handlers (kept in sync after each render).
  const selectedRef = useRef<EditTarget | null>(null);
  const editingRef = useRef(true);
  const deviceRef = useRef<Device>("desktop");
  const pageKeyRef = useRef("home");
  const pageEditableRef = useRef(true);
  const [panel, setPanel] = useState<PanelKey | null>("add");
  const [sheet, setSheet] = useState<{ kind: "panel"; panel: PanelKey } | { kind: "inspector" } | { kind: "more" } | null>(null);
  const [media, setMedia] = useState<{ kind: MediaKind; onPick: (url: string) => void } | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  /** product opened from its "Modifier" button in the preview */
  const [productEdit, setProductEdit] = useState<Product | null>(null);
  const reloadScroll = useRef<number | null>(null);
  const [frameReady, setFrameReady] = useState(false);
  const [layoutWide, setLayoutWide] = useState(wide);
  // Switching between the computer and phone layouts re-creates the frame:
  // reopen it on the page that was shown.
  if (layoutWide !== wide) {
    setLayoutWide(wide);
    setFrameReady(false);
    setFrameSrc(path);
  }
  const frameRef = useRef<HTMLIFrameElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState({ w: 0, h: 0 });

  const toast = useCallback((msg: string, tone: "ok" | "error" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, msg, tone }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "error" ? 6000 : 3500);
  }, []);

  const post = useCallback((msg: ToPreview) => {
    frameRef.current?.contentWindow?.postMessage(msg, window.location.origin);
  }, []);

  // After a change: if the page on screen no longer exists (restored version,
  // deleted page...), go back to the home page.
  const ensurePage = useCallback(
    (next: SiteContent) => {
      if (pageEditableRef.current && !next.pages[pageKeyRef.current]) {
        pageKeyRef.current = "home";
        setPageKey("home");
        post({ type: "g4l:navigate", path: "/" });
      }
    },
    [post]
  );
  const syncHist = useCallback(() => setHist({ undo: undoRef.current.length, redo: redoRef.current.length }), []);
  const flushRef = useRef<(force?: boolean) => Promise<boolean>>(async () => false);

  // ---- saving ---------------------------------------------------------------
  const flushSave = useCallback(
    async (force = false): Promise<boolean> => {
      window.clearTimeout(saveTimer.current);
      window.clearTimeout(retryTimer.current);
      if (!dbReadyRef.current) return false;
      if (inFlight.current) await inFlight.current;
      if (!pending.current && !(force && !draftExists.current)) return true;
      const c = contentRef.current;
      if (!c) return false;
      pending.current = false;
      setSaveState("saving");
      const p = (async () => {
        const { error } = await supabase.from("site_content").upsert({ id: "draft", content: c, updated_at: new Date().toISOString() });
        return !error;
      })();
      inFlight.current = p;
      const ok = await p;
      inFlight.current = null;
      if (!ok) {
        pending.current = true;
        setSaveState("error");
        retryTimer.current = window.setTimeout(() => void flushRef.current(), 8000);
        return false;
      }
      draftExists.current = true;
      if (pending.current) {
        setSaveState("dirty");
        saveTimer.current = window.setTimeout(() => void flushRef.current(), SAVE_DELAY);
      } else {
        setSaveState("saved");
        if (contentRef.current === c) clearBackup();
      }
      return true;
    },
    [supabase]
  );
  useLayoutEffect(() => {
    flushRef.current = flushSave;
  }, [flushSave]);

  const scheduleSave = useCallback(() => {
    pending.current = true;
    window.clearTimeout(backupTimer.current);
    backupTimer.current = window.setTimeout(() => contentRef.current && writeBackup(contentRef.current), 300);
    if (!dbReadyRef.current) {
      setSaveState("local");
      return;
    }
    setSaveState((s) => (s === "saving" ? s : "dirty"));
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => void flushSave(), SAVE_DELAY);
  }, [flushSave]);

  const update = useCallback(
    (fn: (c: SiteContent) => SiteContent, key?: string) => {
      const prev = contentRef.current;
      if (!prev) return;
      const next = fn(prev);
      if (next === prev) return;
      const now = Date.now();
      const merge = !!key && lastEdit.current.key === key && now - lastEdit.current.at < 1500;
      if (!merge) {
        undoRef.current.push(prev);
        if (undoRef.current.length > UNDO_LIMIT) undoRef.current.shift();
      }
      lastEdit.current = { key, at: now };
      redoRef.current = [];
      contentRef.current = next;
      setContent(next);
      syncHist();
      ensurePage(next);
      scheduleSave();
    },
    [scheduleSave, syncHist, ensurePage]
  );

  const undo = useCallback(() => {
    const prev = undoRef.current.pop();
    if (!prev || !contentRef.current) return;
    redoRef.current.push(contentRef.current);
    contentRef.current = prev;
    lastEdit.current = { at: 0 };
    setContent(prev);
    syncHist();
    ensurePage(prev);
    scheduleSave();
  }, [scheduleSave, syncHist, ensurePage]);

  const redo = useCallback(() => {
    const next = redoRef.current.pop();
    if (!next || !contentRef.current) return;
    undoRef.current.push(contentRef.current);
    contentRef.current = next;
    lastEdit.current = { at: 0 };
    setContent(next);
    syncHist();
    ensurePage(next);
    scheduleSave();
  }, [scheduleSave, syncHist, ensurePage]);

  // ---- loading --------------------------------------------------------------
  const load = useCallback(async () => {
    const { data, error } = await supabase.from("site_content").select("id, content, updated_at");
    const backup = readBackup();
    let base: SiteContent;
    let recovered = false;
    if (error) {
      if (!isMissingTable(error)) {
        setLoadError("Impossible de charger le site. Vérifiez votre connexion internet.");
        return;
      }
      dbReadyRef.current = false;
      setDbReady(false);
      base = backup ? normalizeContent(backup.content) : defaultContent();
      setSaveState("local");
    } else {
      const rows = (data ?? []) as { id: string; content: unknown; updated_at: string }[];
      const draft = rows.find((r) => r.id === "draft");
      const pub = rows.find((r) => r.id === "published");
      const pubContent = normalizeContent(pub?.content ?? null);
      setPublishedJson(JSON.stringify(pubContent));
      draftExists.current = !!draft;
      base = draft ? normalizeContent(draft.content) : pubContent;
      // A newer copy on this device means the last save did not reach the server.
      if (backup && (!draft || backup.at > Date.parse(draft.updated_at))) {
        base = normalizeContent(backup.content);
        recovered = true;
      } else if (backup) {
        clearBackup();
      }
      setSaveState("saved");
    }
    contentRef.current = base;
    setContent(base);
    if (recovered) {
      scheduleSave();
      toast("Vos dernières modifications (pas encore enregistrées) ont été récupérées.");
    }
  }, [supabase, scheduleSave, toast]);

  useEffect(() => {
    // Loading the draft from the server once, when the editor opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // Warn before leaving with unsaved changes; save when the app goes to the background.
  useEffect(() => {
    const onBefore = (e: BeforeUnloadEvent) => {
      if (pending.current || inFlight.current) {
        if (contentRef.current) writeBackup(contentRef.current);
        e.preventDefault();
      }
    };
    const onHide = () => {
      if (document.visibilityState === "hidden" && pending.current) {
        if (contentRef.current) writeBackup(contentRef.current);
        void flushSave();
      }
    };
    window.addEventListener("beforeunload", onBefore);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("beforeunload", onBefore);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [flushSave]);

  // ---- selection & navigation ----------------------------------------------
  const select = useCallback(
    (t: EditTarget | null, opts?: { scroll?: boolean }) => {
      setSelected(t);
      post({ type: "g4l:select", target: t, scroll: opts?.scroll });
    },
    [post]
  );
  const hover = useCallback((t: EditTarget | null) => post({ type: "g4l:hover", target: t }), [post]);

  const goToPage = useCallback(
    (key: string) => {
      setPageKey(key);
      setPageEditable(true);
      setSelected(null);
      const target = pagePath(key);
      if (frameReady) {
        post({ type: "g4l:select", target: null });
        post({ type: "g4l:navigate", path: target });
      } else {
        setFrameSrc(target);
      }
    },
    [post, frameReady]
  );

  const setDevice = useCallback((d: Device) => setDeviceState(d), []);
  const openMedia = useCallback((kind: MediaKind, onPick: (url: string) => void) => setMedia({ kind, onPick }), []);
  const replay = useCallback((id: string) => post({ type: "g4l:replay", id }), [post]);
  const previewIntro = useCallback(() => post({ type: "g4l:intro" }), [post]);
  const openPanel = useCallback(
    (p: PanelKey) => {
      if (wide) setPanel(p);
      else setSheet({ kind: "panel", panel: p });
    },
    [wide]
  );

  // The selection, unless its block is gone (undo, restored version...) or on another page.
  const sel = useMemo<EditTarget | null>(() => {
    if (!content || selected?.kind !== "node") return selected;
    const f = findNode(content, selected.id);
    return !f || (f.zone.kind === "page" && f.zone.page !== pageKey) ? null : selected;
  }, [content, selected, pageKey]);

  // ---- actions from the toolbar in the page ---------------------------------
  const runAction = useCallback(
    (id: string, action: NodeAction) => {
      const c = contentRef.current;
      if (!c) return;
      const f = findNode(c, id);
      if (!f) return;
      switch (action) {
        case "delete": {
          if (hasLocked(f.node)) {
            toast(
              f.node.locked
                ? "Le catalogue principal ne peut pas être supprimé. Vous pouvez le masquer : Style → Affichage."
                : "Ce bloc contient le catalogue principal : sortez d'abord le catalogue (Structure) pour pouvoir le supprimer.",
              "error"
            );
            return;
          }
          let next: string | null = null;
          update((cc) => {
            const r = deleteNode(cc, id);
            next = r.next;
            return r.content;
          });
          select(next ? { kind: "node", id: next } : null);
          toast("Élément supprimé. Flèche ↶ pour annuler.");
          return;
        }
        case "duplicate": {
          if (hasLocked(f.node)) {
            toast("Le catalogue principal ne peut pas être dupliqué. Ajoutez plutôt un bloc « Produits ».", "error");
            return;
          }
          let nid: string | null = null;
          update((cc) => {
            const r = duplicate(cc, id);
            nid = r.id;
            return r.content;
          });
          if (nid) select({ kind: "node", id: nid }, { scroll: true });
          return;
        }
        case "up":
          update((cc) => moveSibling(cc, id, -1));
          return;
        case "down":
          update((cc) => moveSibling(cc, id, 1));
          return;
        case "parent":
          select(f.parent ? { kind: "node", id: f.parent.id } : null, { scroll: true });
          return;
        case "add":
          select({ kind: "node", id });
          openPanel("add");
          return;
        case "edit-text":
          return;
      }
    },
    [update, select, toast, openPanel]
  );

  const shortcut = useCallback(
    (key: string, shift: boolean) => {
      if (key === "z") {
        if (shift) redo();
        else undo();
        return true;
      }
      if (key === "y") {
        redo();
        return true;
      }
      if (key === "s") {
        void flushSave(true).then((ok) => ok && dbReadyRef.current && toast("Enregistré"));
        return true;
      }
      if (key === "d") {
        const s = selectedRef.current;
        if (s?.kind === "node") runAction(s.id, "duplicate");
        return true;
      }
      return false;
    },
    [undo, redo, flushSave, toast, runAction]
  );

  // ---- messages from the preview -------------------------------------------
  const handlers = useRef({ runAction, shortcut, update, select });
  useLayoutEffect(() => {
    handlers.current = { runAction, shortcut, update, select };
    selectedRef.current = sel;
    editingRef.current = editing;
    deviceRef.current = device;
    pageKeyRef.current = pageKey;
    pageEditableRef.current = pageEditable;
  });

  const openProduct = useCallback(
    async (id: string) => {
      const { data, error } = await supabase.from("products").select("*").eq("id", id).single();
      if (error || !data) {
        toast("Ce produit est introuvable (il a peut-être été supprimé).", "error");
        return;
      }
      setProductEdit(data as Product);
    },
    [supabase, toast],
  );
  const openProductRef = useRef(openProduct);
  useEffect(() => {
    openProductRef.current = openProduct;
  });

  /** Reloads the preview so it shows the product as saved, staying at the same place on the page. */
  const reloadPreview = () => {
    const w = frameRef.current?.contentWindow;
    if (!w) return;
    reloadScroll.current = w.scrollY;
    w.location.reload();
  };

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      const msg = event.data;
      if (!isFromPreview(msg)) return;
      const h = handlers.current;
      switch (msg.type) {
        case "g4l:hello":
          setFrameReady(true);
          if (contentRef.current) {
            post({ type: "g4l:content", content: contentRef.current, editing: editingRef.current, device: deviceRef.current });
            post({ type: "g4l:select", target: selectedRef.current });
          }
          if (reloadScroll.current !== null) {
            const y = reloadScroll.current;
            reloadScroll.current = null;
            // products load a moment after the page: scroll back a few times while it grows
            [150, 600, 1200].forEach((ms) => window.setTimeout(() => frameRef.current?.contentWindow?.scrollTo(0, y), ms));
          }
          return;
        case "g4l:location":
          setPath(msg.path);
          setPageEditable(!!msg.pageKey);
          if (msg.pageKey) setPageKey(msg.pageKey);
          return;
        case "g4l:select":
          setSelected(msg.target);
          post({ type: "g4l:select", target: msg.target });
          return;
        case "g4l:text":
          h.update((c) => applyText(c, msg.target, msg.value));
          return;
        case "g4l:pos":
          h.update((c) => setPos(c, msg.id, msg.pos, msg.mobile), `pos:${msg.id}:${msg.mobile ? "m" : "d"}`);
          return;
        case "g4l:style":
          h.update((c) => patchStyle(c, msg.id, msg.patch, msg.mobile ? "mobile" : "desktop"), `drag:${msg.id}:${Object.keys(msg.patch).join(",")}`);
          return;
        case "g4l:action":
          h.runAction(msg.id, msg.action);
          return;
        case "g4l:key":
          h.shortcut(msg.key, msg.shift);
          return;
        case "g4l:rendered":
          return;
        case "g4l:product":
          void openProductRef.current(msg.id);
          return;
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [post]);

  // Push every change to the preview.
  useEffect(() => {
    if (content && frameReady) post({ type: "g4l:content", content, editing, device });
  }, [content, editing, device, frameReady, post]);

  // Keyboard shortcuts in the editor itself.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable;
      const ctrl = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (ctrl && k === "s") {
        e.preventDefault();
        shortcut("s", false);
        return;
      }
      if (typing || media) return;
      if (ctrl && ["z", "y", "d"].includes(k)) {
        e.preventDefault();
        shortcut(k, e.shiftKey);
        return;
      }
      const s = selectedRef.current;
      if (s?.kind === "node" && (e.key === "Delete" || e.key === "Backspace")) {
        e.preventDefault();
        runAction(s.id, "delete");
      } else if (s && e.key === "Escape") {
        e.preventDefault();
        if (s.kind === "node") runAction(s.id, "parent");
        else select(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut, runAction, select, media]);

  // ---- publish --------------------------------------------------------------
  const unpublished = useMemo(() => !!content && publishedJson !== null && JSON.stringify(content) !== publishedJson, [content, publishedJson]);

  const publish = useCallback(async () => {
    if (!dbReadyRef.current) {
      toast("La publication n'est pas encore possible : la base de données de l'éditeur n'est pas installée.", "error");
      return;
    }
    setPublishing(true);
    try {
      const saved = await flushSave(true);
      if (!saved) {
        toast("Impossible d'enregistrer. Vérifiez votre connexion internet puis réessayez.", "error");
        return;
      }
      const snapshot = contentRef.current;
      const res = await publishSite();
      if (res.ok) {
        if (snapshot) setPublishedJson(JSON.stringify(snapshot));
        toast("C'est en ligne ! Vos clientes voient maintenant le nouveau site.");
      } else {
        toast(res.error, "error");
      }
    } catch {
      toast("La publication a échoué. Réessayez dans un instant.", "error");
    } finally {
      setPublishing(false);
    }
  }, [flushSave, toast]);

  // ---- preview size ----------------------------------------------------------
  const ready = content !== null;
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setStage({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready, wide]);


  const pad = wide ? 24 : 0;
  const availW = Math.max(200, stage.w - pad * 2);
  const availH = Math.max(200, stage.h - pad * 2);
  // On a phone, the phone preview takes the exact screen width (crisp, no scaling).
  const frameW = device === "mobile" && !wide && availW >= 320 && availW <= 480 ? availW : DEVICE_WIDTH[device];
  const scale = Math.min(1, availW / frameW);
  const frameH = availH / scale;

  // ---- editor api -------------------------------------------------------------
  const bp = device === "mobile" ? "mobile" : "desktop";
  const api = useMemo<EditorApi | null>(
    () =>
      content
        ? {
            content,
            update,
            selected: sel,
            select,
            hover,
            device,
            setDevice,
            bp,
            pageKey,
            pageEditable,
            goToPage,
            openMedia,
            replay,
            previewIntro,
            toast,
            openPanel,
            canSave: dbReady,
          }
        : null,
    [content, update, sel, select, hover, device, setDevice, bp, pageKey, pageEditable, goToPage, openMedia, replay, previewIntro, toast, openPanel, dbReady]
  );

  // ---- render -------------------------------------------------------------------
  if (loadError) {
    return (
      <div className="h-dvh flex flex-col items-center justify-center gap-4 bg-zinc-50 text-zinc-700 p-6 text-center">
        <CircleAlert className="text-rose-500" size={32} />
        <p className="text-sm max-w-sm">{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setLoadError(null);
            void load();
          }}
          className="h-10 px-4 rounded-xl bg-rose-600 text-white text-sm font-semibold flex items-center gap-2"
        >
          <RefreshCw size={15} /> Réessayer
        </button>
        <Link href="/admin" className="text-sm text-zinc-500 underline">
          Retour à l&apos;admin
        </Link>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="h-dvh flex flex-col items-center justify-center gap-3 bg-zinc-50 text-zinc-500">
        <Loader2 className="animate-spin text-rose-500" size={28} />
        <p className="text-sm">Ouverture de l&apos;éditeur…</p>
      </div>
    );
  }

  const page = content.pages[pageKey];
  const pageTitle = pageEditable ? pageName(pageKey, page) : path.startsWith("/product") ? "Fiche produit" : path.startsWith("/order") ? "Suivi de commande" : path;
  const selectedNode = sel?.kind === "node" ? findNode(content, sel.id)?.node : undefined;
  const selectedLabel = selectedNode ? nodeLabel(selectedNode, TYPE_NAMES) : sel ? targetTitle(sel) : "";
  const canUndo = hist.undo > 0;
  const canRedo = hist.redo > 0;

  const renderPanel = (key: PanelKey, close?: () => void) => {
    switch (key) {
      case "add":
        return <AddPanel onDone={close} />;
      case "layers":
        return <LayersPanel onPick={close} />;
      case "pages":
        return <PagesPanel />;
      case "theme":
        return <ThemePanel />;
      case "header":
        return <HeaderPanel />;
      case "texts":
        return <TextsPanel />;
      case "settings":
        return <SettingsPanel />;
      case "history":
        return <HistoryPanel />;
    }
  };

  const inspector =
    sel?.kind === "node" && selectedNode ? (
      <NodeInspector key={sel.id} id={sel.id} />
    ) : sel && sel.kind !== "node" ? (
      <TargetInspector key={targetKey(sel)} target={sel} />
    ) : null;

  const saveBadge = (() => {
    switch (saveState) {
      case "saving":
        return { icon: <Loader2 size={14} className="animate-spin" />, text: "Enregistrement…", cls: "text-zinc-500" };
      case "dirty":
        return { icon: <span className="w-2 h-2 rounded-full bg-amber-400" />, text: "Modifié", cls: "text-zinc-500" };
      case "error":
        return { icon: <CircleAlert size={14} />, text: "Non enregistré", cls: "text-red-600" };
      case "local":
        return { icon: <CloudOff size={14} />, text: "Sur cet appareil", cls: "text-amber-700" };
      case "saved":
        return { icon: <Check size={14} />, text: "Enregistré", cls: "text-emerald-600" };
      default:
        return null;
    }
  })();

  const deviceSwitch = (labels: "always" | "wide") => (
    <div className="flex p-0.5 rounded-lg bg-zinc-100">
      {(
        [
          ["desktop", Monitor, "Ordinateur"],
          ["tablet", Tablet, "Tablette"],
          ["mobile", Smartphone, "Téléphone"],
        ] as const
      ).map(([d, Icon, label]) => (
        <button
          key={d}
          type="button"
          title={`Version ${label.toLowerCase()}`}
          onClick={() => setDevice(d)}
          className={`h-8 px-2.5 rounded-md flex items-center justify-center gap-1.5 text-xs font-medium ${labels === "always" ? "flex-1" : ""} ${
            device === d ? "bg-white text-rose-700 shadow-sm" : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <Icon size={15} />
          <span className={labels === "always" ? "" : "hidden xl:inline"}>{label}</span>
        </button>
      ))}
    </div>
  );

  const modeButtons = (
    <div className="flex p-0.5 rounded-lg bg-zinc-100">
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={`h-8 px-2.5 rounded-md flex items-center gap-1.5 text-xs font-medium ${editing ? "bg-white text-rose-700 shadow-sm" : "text-zinc-500 hover:text-zinc-800"}`}
      >
        <Pencil size={14} /> Modifier
      </button>
      <button
        type="button"
        onClick={() => {
          setEditing(false);
          select(null);
        }}
        className={`h-8 px-2.5 rounded-md flex items-center gap-1.5 text-xs font-medium ${!editing ? "bg-white text-rose-700 shadow-sm" : "text-zinc-500 hover:text-zinc-800"}`}
      >
        <Eye size={14} /> Aperçu
      </button>
    </div>
  );

  const undoButtons = (
    <div className="flex items-center">
      <button type="button" onClick={undo} disabled={!canUndo} title="Annuler (Ctrl+Z)" className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-600 hover:bg-zinc-100 disabled:opacity-30">
        <Undo2 size={17} />
      </button>
      <button type="button" onClick={redo} disabled={!canRedo} title="Rétablir (Ctrl+Y)" className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-600 hover:bg-zinc-100 disabled:opacity-30">
        <Redo2 size={17} />
      </button>
    </div>
  );

  const publishButton = (
    <button
      type="button"
      onClick={() => void publish()}
      disabled={publishing || !dbReady}
      title={unpublished ? "Des modifications ne sont pas encore en ligne" : "Le site en ligne est à jour"}
      className="relative h-9 px-3.5 rounded-lg bg-rose-600 text-white text-sm font-semibold flex items-center gap-1.5 hover:bg-rose-700 disabled:opacity-50 shrink-0"
    >
      {publishing ? <Loader2 size={15} className="animate-spin" /> : <Rocket size={15} />}
      Publier
      {unpublished && !publishing && <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 ring-2 ring-white" />}
    </button>
  );

  const preview = (
    <div ref={stageRef} className="relative flex-1 min-w-0 min-h-0 overflow-hidden bg-zinc-200/70">
      <div
        className="absolute left-1/2 shadow-xl bg-white"
        style={{
          top: pad,
          width: frameW * scale,
          height: frameH * scale,
          transform: "translateX(-50%)",
          borderRadius: wide && device !== "desktop" ? 18 : wide ? 6 : 0,
          overflow: "hidden",
        }}
      >
        <iframe
          ref={frameRef}
          src={frameSrc}
          title="Aperçu du site"
          style={{ width: frameW, height: frameH, transform: `scale(${scale})`, transformOrigin: "0 0", border: 0, display: "block" }}
        />
      </div>
      {!frameReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-100/80">
          <Loader2 className="animate-spin text-rose-500" size={26} />
        </div>
      )}
    </div>
  );

  const banner = !dbReady ? (
    <div className="px-4 py-2 text-[12px] leading-snug bg-amber-50 text-amber-800 border-b border-amber-200 flex items-center gap-2 shrink-0">
      <CloudOff size={15} className="shrink-0" />
      <span>
        L&apos;enregistrement en ligne n&apos;est pas encore activé (la base de données de l&apos;éditeur doit être installée une fois). Vos modifications sont gardées sur cet appareil en attendant.
      </span>
    </div>
  ) : null;

  const emptyInspector = (
    <div className="h-full overflow-y-auto p-6 text-center flex flex-col items-center">
      <span className="mt-8 w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
        <MousePointerClick size={26} />
      </span>
      <p className="mt-4 text-[15px] font-semibold text-zinc-800">Cliquez sur un élément de la page pour le modifier</p>
      <ul className="mt-5 space-y-3 text-left text-[13px] text-zinc-600 leading-snug">
        <li>✏️ Double-cliquez sur un texte pour l&apos;écrire directement.</li>
        <li>➕ « Ajouter » pour mettre des photos, vidéos, animations, boutons, sections…</li>
        <li>✋ Dans une composition libre, faites glisser les éléments où vous voulez.</li>
        <li>📱 Changez la version téléphone séparément avec le bouton téléphone en haut.</li>
        <li>💾 Tout est enregistré automatiquement. Les clientes ne voient rien avant « Publier ».</li>
      </ul>
    </div>
  );

  // ---- desktop layout ----------------------------------------------------------
  const siteCategories = content?.settings.categories ?? [];
  const productForm = productEdit && (
    <ProductForm
      key={productEdit.id}
      categories={siteCategories.includes(productEdit.category) ? siteCategories : [...siteCategories, productEdit.category]}
      product={productEdit}
      defaultCategory={productEdit.category}
      onClose={() => setProductEdit(null)}
      onSaved={(title) => {
        toast(`Produit enregistré : ${title}`);
        setProductEdit(null);
        reloadPreview();
      }}
    />
  );

  if (wide) {
    return (
      <EditorContext.Provider value={api!}>
        <div className="h-dvh flex flex-col bg-white text-zinc-900 font-sans">
          <header className="h-14 shrink-0 border-b border-zinc-200 flex items-center gap-3 px-3">
            <Link href="/admin" className="h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-sm text-zinc-600 hover:bg-zinc-100" title="Retour à l'admin">
              <ArrowLeft size={16} /> Admin
            </Link>
            <span className="w-px h-6 bg-zinc-200" />
            <button
              type="button"
              onClick={() => setPanel("pages")}
              className="h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-100 max-w-[240px]"
              title="Changer de page"
            >
              <FileText size={15} className="text-zinc-400 shrink-0" />
              <span className="truncate">{pageTitle}</span>
              <ChevronDown size={14} className="text-zinc-400 shrink-0" />
            </button>
            <div className="flex-1 flex items-center justify-center gap-2">
              {deviceSwitch("wide")}
              {modeButtons}
            </div>
            {undoButtons}
            {saveBadge && (
              <span className={`flex items-center gap-1.5 text-xs xl:w-[118px] ${saveBadge.cls}`} title={saveBadge.text}>
                {saveBadge.icon}
                <span className="hidden xl:inline">{saveBadge.text}</span>
              </span>
            )}
            <a href="/" target="_blank" rel="noreferrer" className="h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-sm text-zinc-600 hover:bg-zinc-100" title="Voir le site en ligne">
              <ExternalLink size={15} /> <span className="hidden xl:inline">Voir le site</span>
            </a>
            {publishButton}
          </header>
          {banner}
          <div className="flex-1 min-h-0 flex">
            <nav className="w-[68px] shrink-0 border-r border-zinc-200 flex flex-col items-center py-2 gap-1 overflow-y-auto">
              {PANELS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPanel(panel === p.key ? null : p.key)}
                  className={`w-[58px] py-2 rounded-xl flex flex-col items-center gap-1 text-[10.5px] font-medium ${
                    panel === p.key ? "bg-rose-50 text-rose-700" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
                  }`}
                >
                  <p.icon size={19} strokeWidth={1.8} />
                  {p.label}
                </button>
              ))}
            </nav>
            {panel && (
              <aside className="w-[310px] shrink-0 border-r border-zinc-200 flex flex-col min-h-0">
                <div className="h-11 shrink-0 px-4 flex items-center justify-between border-b border-zinc-100">
                  <h2 className="text-sm font-semibold">{panelInfo(panel).title}</h2>
                  <button type="button" onClick={() => setPanel(null)} className="w-7 h-7 rounded-md flex items-center justify-center text-zinc-400 hover:bg-zinc-100" aria-label="Fermer">
                    <X size={15} />
                  </button>
                </div>
                <div className="flex-1 min-h-0">{renderPanel(panel)}</div>
              </aside>
            )}
            {preview}
            <aside className="w-[340px] shrink-0 border-l border-zinc-200 flex flex-col min-h-0">
              {inspector ? (
                <>
                  {sel?.kind !== "node" && (
                    <div className="h-11 shrink-0 px-4 flex items-center justify-between border-b border-zinc-100">
                      <h2 className="text-sm font-semibold truncate">{selectedLabel}</h2>
                      <button type="button" onClick={() => select(null)} className="w-7 h-7 rounded-md flex items-center justify-center text-zinc-400 hover:bg-zinc-100" aria-label="Fermer">
                        <X size={15} />
                      </button>
                    </div>
                  )}
                  <div className="flex-1 min-h-0">{inspector}</div>
                </>
              ) : (
                emptyInspector
              )}
            </aside>
          </div>
          <Toasts toasts={toasts} />
          {media && <MediaLibrary kind={media.kind} onPick={media.onPick} onClose={() => setMedia(null)} />}
        {productForm}
        </div>
      </EditorContext.Provider>
    );
  }

  // ---- phone / tablet layout ------------------------------------------------------
  // The settings sheet sits under the preview (not over it), so the change is
  // visible while editing.
  const sheetTitle = !sheet
    ? ""
    : sheet.kind === "inspector"
    ? sel?.kind === "node"
      ? "Réglages de l'élément"
      : selectedLabel
    : sheet.kind === "more"
    ? "Plus d'options"
    : panelInfo(sheet.panel).title;
  const closeSheet = () => setSheet(null);

  return (
    <EditorContext.Provider value={api!}>
      <div className="relative h-dvh flex flex-col bg-white text-zinc-900 font-sans">
        <header className="h-14 shrink-0 border-b border-zinc-200 flex items-center gap-1 px-1.5">
          <Link href="/admin" className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-600 shrink-0" aria-label="Retour à l'admin">
            <ArrowLeft size={19} />
          </Link>
          <button type="button" onClick={() => setSheet({ kind: "panel", panel: "pages" })} className="flex-1 min-w-0 h-10 px-1.5 rounded-lg flex items-center gap-1 text-left">
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold text-zinc-800 truncate">{pageTitle}</span>
              {saveBadge && <span className={`flex items-center gap-1 text-[10.5px] ${saveBadge.cls}`}>{saveBadge.text}</span>}
            </span>
            <ChevronDown size={14} className="text-zinc-400 shrink-0" />
          </button>
          {undoButtons}
          {publishButton}
        </header>
        {banner}
        <div className="relative flex-1 min-h-0 flex flex-col">
          {preview}
          {sel && editing && !sheet && (
            <div className="absolute left-2 right-2 bottom-2 z-40 flex items-center gap-2 rounded-2xl bg-zinc-900 text-white pl-4 pr-1.5 py-1.5 shadow-xl">
              <span className="flex-1 min-w-0 text-[13px] truncate">{selectedLabel}</span>
              <button type="button" onClick={() => setSheet({ kind: "inspector" })} className="h-9 px-3.5 rounded-xl bg-rose-600 text-sm font-semibold flex items-center gap-1.5">
                <Pencil size={14} /> Modifier
              </button>
              <button type="button" onClick={() => select(null)} className="w-9 h-9 rounded-xl flex items-center justify-center text-zinc-300" aria-label="Désélectionner">
                <X size={17} />
              </button>
            </div>
          )}
        </div>

        {sheet ? (
          <div className="h-[56dvh] shrink-0 bg-white rounded-t-2xl shadow-[0_-8px_30px_rgba(0,0,0,0.12)] border-t border-zinc-200 flex flex-col -mt-3 relative z-10 pb-[env(safe-area-inset-bottom)]">
            <div className="h-12 shrink-0 px-4 flex items-center justify-between border-b border-zinc-100">
              <h2 className="text-[15px] font-semibold truncate">{sheetTitle}</h2>
              <button type="button" onClick={closeSheet} className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100" aria-label="Fermer">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              {sheet.kind === "panel" && renderPanel(sheet.panel, closeSheet)}
              {sheet.kind === "inspector" && (inspector ?? emptyInspector)}
              {sheet.kind === "more" && (
                <div className="h-full overflow-y-auto p-3 space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                    {PANELS.filter((p) => !["add", "layers", "theme"].includes(p.key)).map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => setSheet({ kind: "panel", panel: p.key })}
                        className="rounded-xl border border-zinc-200 py-3 flex flex-col items-center gap-1.5 text-[12px] font-medium text-zinc-700"
                      >
                        <p.icon size={20} strokeWidth={1.8} className="text-rose-600" />
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-zinc-500 mb-1.5">Version du site à modifier</p>
                    {deviceSwitch("always")}
                    <p className="mt-1.5 text-[11px] text-zinc-400 leading-snug">
                      Les tailles, marges, etc. réglées en version téléphone ne changent pas la version ordinateur.
                    </p>
                  </div>
                  <a href="/" target="_blank" rel="noreferrer" className="h-11 rounded-xl border border-zinc-200 flex items-center justify-center gap-2 text-sm text-zinc-700">
                    <ExternalLink size={15} /> Voir le site en ligne
                  </a>
                </div>
              )}
            </div>
          </div>
        ) : (
          <nav className="shrink-0 border-t border-zinc-200 grid grid-cols-5 bg-white pb-[env(safe-area-inset-bottom)]">
            {(
              [
                ["add", Plus, "Ajouter"],
                ["layers", Layers, "Structure"],
                ["theme", Palette, "Thème"],
              ] as const
            ).map(([k, Icon, label]) => (
              <button key={k} type="button" onClick={() => setSheet({ kind: "panel", panel: k })} className="h-[64px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-600">
                <Icon size={21} strokeWidth={1.8} />
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                if (editing) select(null);
                setEditing(!editing);
              }}
              className={`h-[64px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${editing ? "text-zinc-600" : "text-rose-600"}`}
            >
              {editing ? <Eye size={21} strokeWidth={1.8} /> : <Pencil size={21} strokeWidth={1.8} />}
              {editing ? "Aperçu" : "Modifier"}
            </button>
            <button type="button" onClick={() => setSheet({ kind: "more" })} className="h-[64px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-600">
              <Ellipsis size={21} strokeWidth={1.8} />
              Plus
            </button>
          </nav>
        )}
        <Toasts toasts={toasts} top={64} />
        {media && <MediaLibrary kind={media.kind} onPick={media.onPick} onClose={() => setMedia(null)} />}
        {productForm}
      </div>
    </EditorContext.Provider>
  );
}

function Toasts({ toasts, top }: { toasts: Toast[]; top?: number }) {
  if (!toasts.length) return null;
  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 z-[400] flex flex-col items-center gap-2 w-[min(92vw,420px)] pointer-events-none"
      style={top !== undefined ? { top } : { bottom: 24 }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`px-4 py-2.5 rounded-xl shadow-lg text-[13px] leading-snug text-center ${t.tone === "error" ? "bg-red-600 text-white" : "bg-zinc-900 text-white"}`}
        >
          {t.msg}
        </div>
      ))}
    </div>
  );
}
