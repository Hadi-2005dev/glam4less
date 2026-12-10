"use client";

import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { EditTarget, SiteContent } from "@/lib/site/types";
import type { Device, FromPreview, ToPreview } from "@/lib/site/bridge";
import { targetKey } from "@/lib/site/bridge";
import { themeCss } from "@/lib/site/css";
import { fontStylesheets } from "@/lib/site/fonts";
import { fillText } from "@/lib/site/texts";
import type { Tokens } from "@/lib/site/richtext";
import { pageKeyFromPath } from "@/lib/site/tree";
import { AnimationObserver } from "./AnimationObserver";
import { Intro } from "../Intro";
import { EditOverlay } from "./EditOverlay";

type SiteContextValue = {
  content: SiteContent;
  /** Inside the editor's preview frame. */
  inEditor: boolean;
  /** Inside the editor AND in "edit" mode (clicks select instead of navigating). */
  editing: boolean;
  device: Device;
  selectedKey: string;
  tokens: Tokens;
  t: (key: string, vars?: Record<string, string | number>) => string;
  money: (n: number) => string;
  /** Prices with cents: $8.00 */
  price: (n: number) => string;
  postToEditor: (msg: FromPreview) => void;
};

const SiteContext = createContext<SiteContextValue | null>(null);

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used within SiteProvider");
  return ctx;
}

/** Same as useSite but returns null outside the provider (never throws). */
export function useSiteOptional() {
  return useContext(SiteContext);
}

export function SiteProvider({ initialContent, children }: { initialContent: SiteContent; children: React.ReactNode }) {
  const [content, setContent] = useState(initialContent);
  const [inEditor, setInEditor] = useState(false);
  const [editing, setEditing] = useState(false);
  /** > 0 while the editor is previewing the opening animation */
  const [introRun, setIntroRun] = useState(0);
  const [device, setDevice] = useState<Device>("desktop");
  const [selected, setSelected] = useState<EditTarget | null>(null);
  const [scrollToSelection, setScrollToSelection] = useState(0);
  const [hovered, setHovered] = useState<EditTarget | null>(null);
  const router = useRouter();

  // Server-rendered published content changes after a publish + navigation.
  const lastInitial = useRef(initialContent);
  useEffect(() => {
    if (lastInitial.current !== initialContent && !inEditor) setContent(initialContent);
    lastInitial.current = initialContent;
  }, [initialContent, inEditor]);

  const postToEditor = useCallback((msg: FromPreview) => {
    if (typeof window === "undefined" || window.parent === window) return;
    window.parent.postMessage(msg, window.location.origin);
  }, []);

  // Handshake with the editor when loaded inside its preview frame.
  useEffect(() => {
    if (window.parent === window) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const msg = event.data as ToPreview;
      if (!msg || typeof msg !== "object" || typeof msg.type !== "string") return;
      switch (msg.type) {
        case "g4l:content":
          setInEditor(true);
          setContent(msg.content);
          setEditing(msg.editing);
          setDevice(msg.device);
          break;
        case "g4l:mode":
          setEditing(msg.editing);
          break;
        case "g4l:select":
          setSelected(msg.target);
          if (msg.scroll) setScrollToSelection((n) => n + 1);
          break;
        case "g4l:hover":
          setHovered(msg.target);
          break;
        case "g4l:navigate":
          router.push(msg.path);
          break;
        case "g4l:intro":
          setIntroRun((n) => n + 1);
          break;
        case "g4l:replay": {
          document.querySelectorAll(`[data-node-id="${CSS.escape(msg.id)}"]`).forEach((el) => {
            el.classList.remove("anim-in");
            void (el as HTMLElement).offsetWidth;
            el.classList.add("anim-in");
          });
          break;
        }
      }
    };
    window.addEventListener("message", onMessage);
    postToEditor({ type: "g4l:hello", path: window.location.pathname + window.location.search });
    return () => window.removeEventListener("message", onMessage);
  }, [postToEditor, router]);

  useEffect(() => {
    if (inEditor) postToEditor({ type: "g4l:rendered" });
  }, [content, inEditor, postToEditor]);

  const value = useMemo<SiteContextValue>(() => {
    const s = content.settings;
    const money = (n: number) => `${s.currency || "$"}${Number.isInteger(n) ? n : n.toFixed(2)}`;
    const tokens: Tokens = {
      year: String(new Date().getFullYear()),
      threshold: money(s.freeDeliveryThreshold),
      fee: money(s.deliveryFee),
      site: s.siteName,
    };
    return {
      content,
      inEditor,
      editing: inEditor && editing,
      device,
      selectedKey: targetKey(selected),
      tokens,
      t: (key, vars) => fillText(content.texts[key] ?? key, { ...tokens, ...vars }),
      money,
      price: (n: number) => `${s.currency || "$"}${Number(n).toFixed(2)}`,
      postToEditor,
    };
  }, [content, inEditor, editing, device, selected, postToEditor]);

  const fonts = useMemo(() => fontStylesheets(content), [content]);
  const theme = useMemo(() => themeCss(content.theme), [content.theme]);

  return (
    <SiteContext.Provider value={value}>
      <style id="g4l-theme" dangerouslySetInnerHTML={{ __html: theme }} />
      {fonts.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="default" />
      ))}
      <AnimationObserver />
      {inEditor && (
        <Suspense fallback={null}>
          <LocationReporter content={content} postToEditor={postToEditor} />
        </Suspense>
      )}
      {children}
      {inEditor && (
        <EditOverlay
          editing={editing}
          selected={selected}
          hovered={hovered}
          scrollSignal={scrollToSelection}
          device={device}
        />
      )}
      {introRun > 0 && <Intro key={introRun} intro={content.settings.intro} preview onDone={() => setIntroRun(0)} />}
    </SiteContext.Provider>
  );
}

/** Tells the editor which page the preview shows (kept apart: useSearchParams needs a Suspense boundary). */
function LocationReporter({ content, postToEditor }: { content: SiteContent; postToEditor: (msg: FromPreview) => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pageKey = pageKeyFromPath(pathname, content);
  useEffect(() => {
    const qs = searchParams.toString();
    postToEditor({ type: "g4l:location", path: pathname + (qs ? `?${qs}` : ""), pageKey });
  }, [pathname, searchParams, pageKey, postToEditor]);
  return null;
}
