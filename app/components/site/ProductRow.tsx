"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useSite } from "./SiteProvider";

/**
 * Products side by side that slide with the finger; on computers, arrows appear when there is
 * more to see. On phones a bit of the next product shows, so it is clear that it slides.
 */
export function ProductRow({ children, columnsDesktop = 4, columnsMobile = 2, gap = 24 }: { children: ReactNode; columnsDesktop?: number; columnsMobile?: number; gap?: number }) {
  const { t } = useSite();
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const start = el.scrollLeft < 8;
      const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
      setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, []);

  // Whole products only, so none stops cut in half
  const slide = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el || el.children.length < 2) return;
    const step = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
    el.scrollBy({ left: dir * step * Math.max(1, Math.floor((el.clientWidth + gap) / step)), behavior: "smooth" });
  };
  const arrow = "hidden md:flex absolute top-[34%] -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-background text-foreground border border-foreground/15 shadow-md items-center justify-center hover:bg-primary hover:text-primary-foreground transition-colors";

  return (
    <div className="relative">
      <div ref={ref} className="g4l-row" style={{ "--row-d": columnsDesktop, "--row-m": columnsMobile, "--row-gap": `${gap}px` } as CSSProperties}>
        {children}
      </div>
      {!edges.start && (
        <button type="button" onClick={() => slide(-1)} aria-label={t("row.previous")} className={`${arrow} -left-3`}>
          <ChevronLeft size={20} />
        </button>
      )}
      {!edges.end && (
        <button type="button" onClick={() => slide(1)} aria-label={t("row.next")} className={`${arrow} -right-3`}>
          <ChevronRight size={20} />
        </button>
      )}
    </div>
  );
}
