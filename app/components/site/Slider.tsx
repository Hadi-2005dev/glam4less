"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Node } from "@/lib/site/types";
import { useSite } from "./SiteProvider";
import { RenderNode } from "./RenderNodes";

function contains(node: Node, key: string): boolean {
  if (`node:${node.id}` === key) return true;
  return !!node.children?.some((c) => contains(c, key));
}

export function Slider({ node, eager }: { node: Node; eager?: boolean }) {
  const { editing, selectedKey } = useSite();
  const slides = node.children ?? [];
  const p = node.props as { autoplay?: number; arrows?: boolean; dots?: boolean; effect?: string };
  const [index, setIndex] = useState(0);
  const count = slides.length;
  const multiple = count > 1;
  const autoplay = Number(p.autoplay) || 0;
  const effect = p.effect === "slide" ? "slide" : "fade";

  // In the editor, show the slide that is being edited.
  useEffect(() => {
    if (!editing || !selectedKey) return;
    const i = slides.findIndex((s) => contains(s, selectedKey));
    if (i >= 0) setIndex(i);
  }, [editing, selectedKey, slides]);

  useEffect(() => {
    if (index >= count && count > 0) setIndex(0);
  }, [index, count]);

  useEffect(() => {
    if (!multiple || !autoplay || editing) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), autoplay * 1000);
    return () => clearInterval(timer);
  }, [multiple, autoplay, editing, count]);

  const goTo = (i: number) => setIndex((i + count) % count);

  if (count === 0) {
    return editing ? <div className="g4l-placeholder" style={{ position: "absolute", inset: 0 }}>Carrousel vide — ajoutez des images</div> : null;
  }

  return (
    <>
      {slides.map((s, i) => (
        <div
          key={s.id}
          className={`g4l-slide ${effect === "slide" ? "g4l-slide-move" : ""}`}
          data-active={i === index ? "true" : "false"}
          aria-hidden={i !== index}
          style={effect === "slide" ? { transform: `translateX(${(i - index) * 100}%)` } : undefined}
        >
          <RenderNode node={s} eager={eager && i === 0} />
        </div>
      ))}

      {multiple && p.arrows !== false && (
        <>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Previous slide"
            className="absolute z-10 left-2 md:left-4 top-1/2 -translate-y-1/2 w-8 h-8 md:w-9 md:h-9 rounded-full bg-white/80 hover:bg-white flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronLeft size={18} className="text-foreground" />
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Next slide"
            className="absolute z-10 right-2 md:right-4 top-1/2 -translate-y-1/2 w-8 h-8 md:w-9 md:h-9 rounded-full bg-white/80 hover:bg-white flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronRight size={18} className="text-foreground" />
          </button>
        </>
      )}
      {multiple && p.dots !== false && (
        <div className="absolute z-10 bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
          {slides.map((s, i) => (
            <button
              type="button"
              key={s.id}
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-white" : "w-1.5 bg-white/60"}`}
            />
          ))}
        </div>
      )}
    </>
  );
}
