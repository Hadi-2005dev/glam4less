"use client";

import { useRef, useState } from "react";
import { useSite } from "./SiteProvider";

/** Photos of the product page: slide with the finger, dots on phones, small photos on computers. */
export function ProductGallery({ photos, alt }: { photos: string[]; alt: string }) {
  const { t } = useSite();
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const frame = "aspect-square md:aspect-[4/5] bg-white md:rounded-2xl overflow-hidden";

  if (photos.length < 2) {
    return (
      <div className={frame}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photos[0]} alt={alt} className="w-full h-full object-contain g4l-photo-in" />
      </div>
    );
  }

  const show = (i: number) => ref.current?.scrollTo({ left: i * ref.current.clientWidth, behavior: "smooth" });

  return (
    <div>
      <div
        ref={ref}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        className={`${frame} g4l-gallery flex !overflow-x-auto snap-x snap-mandatory overscroll-x-contain`}
      >
        {photos.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} loading={i ? "lazy" : "eager"} src={src} alt={i ? `${alt} (${i + 1})` : alt} className="w-full h-full shrink-0 snap-center object-contain g4l-photo-in" />
        ))}
      </div>
      <div className="flex justify-center mt-1 md:hidden">
        {photos.map((src, i) => (
          <button key={src} type="button" onClick={() => show(i)} aria-label={`${t("product.photo")} ${i + 1}`} aria-current={i === index} className="p-2">
            <span className={`block h-2 rounded-full transition-all ${i === index ? "w-5 bg-foreground" : "w-2 bg-foreground/25"}`} />
          </button>
        ))}
      </div>
      <div className="hidden md:flex flex-wrap gap-2 mt-3">
        {photos.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => show(i)}
            aria-label={`${t("product.photo")} ${i + 1}`}
            aria-current={i === index}
            className={`w-16 h-16 bg-white border transition-colors ${i === index ? "border-foreground" : "border-foreground/15 hover:border-foreground/50"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="w-full h-full object-contain" />
          </button>
        ))}
      </div>
    </div>
  );
}
