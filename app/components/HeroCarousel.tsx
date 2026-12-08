"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Slide = {
  src: string;
  alt: string;
};

// Full-bleed banners. The artwork already contains its own text and
// "Shop now" button, so the whole slide is clickable.
// Add more slides here to turn it back into a rotating carousel.
const SLIDES: Slide[] = [
  { src: "/redesign/hero.jpg", alt: "Get your gloss up — shop now" },
];

export function HeroCarousel({ onShopNow }: { onShopNow?: () => void }) {
  const [index, setIndex] = useState(0);
  const multiple = SLIDES.length > 1;

  useEffect(() => {
    if (!multiple) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [multiple]);

  const goTo = (i: number) => setIndex((i + SLIDES.length) % SLIDES.length);

  return (
    <div className="relative w-full aspect-[1145/446] overflow-hidden bg-glam-header group">
      {SLIDES.map((slide, i) => (
        <button
          key={slide.src}
          type="button"
          onClick={onShopNow}
          aria-label={slide.alt}
          className={`absolute inset-0 block w-full h-full cursor-pointer transition-opacity duration-700 ${
            i === index ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        >
          <img src={slide.src} alt={slide.alt} className="w-full h-full object-cover" />
        </button>
      ))}

      {multiple && (
        <>
          <button
            onClick={() => goTo(index - 1)}
            aria-label="Previous slide"
            className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 w-8 h-8 md:w-9 md:h-9 rounded-full bg-white/80 hover:bg-white flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronLeft size={18} className="text-foreground" />
          </button>
          <button
            onClick={() => goTo(index + 1)}
            aria-label="Next slide"
            className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 w-8 h-8 md:w-9 md:h-9 rounded-full bg-white/80 hover:bg-white flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronRight size={18} className="text-foreground" />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
            {SLIDES.map((slide, i) => (
              <button
                key={slide.src}
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? "w-5 bg-white" : "w-1.5 bg-white/60"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
