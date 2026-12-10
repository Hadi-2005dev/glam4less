"use client";

import { useEffect, useRef, useState } from "react";

type LottieAnim = { destroy: () => void; setSpeed: (s: number) => void };

/**
 * Plays a Lottie animation (.json exported from LottieFiles, After Effects...).
 * GIF / video files given here are shown as-is so any "animation" works.
 */
export function LottiePlayer({ src, loop, speed, editing }: { src: string; loop: boolean; speed: number; editing: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const isImage = /\.(gif|webp|png|jpe?g|svg|avif)(\?|$)/i.test(src);
  const isVideo = /\.(mp4|webm|mov|m4v)(\?|$)/i.test(src);

  useEffect(() => {
    if (!src || isImage || isVideo || !ref.current) return;
    let anim: LottieAnim | null = null;
    let cancelled = false;
    setFailed(false);
    (async () => {
      try {
        const [mod, data] = await Promise.all([
          import("lottie-web/build/player/lottie_light"),
          fetch(src).then((r) => {
            if (!r.ok) throw new Error(String(r.status));
            return r.json();
          }),
        ]);
        if (cancelled || !ref.current) return;
        const lottie = (mod as { default: { loadAnimation: (o: object) => LottieAnim } }).default;
        ref.current.innerHTML = "";
        anim = lottie.loadAnimation({ container: ref.current, renderer: "svg", loop, autoplay: true, animationData: data });
        anim.setSpeed(speed || 1);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      anim?.destroy();
    };
  }, [src, loop, speed, isImage, isVideo]);

  if (!src) return editing ? <div className="g4l-media g4l-placeholder">Choisissez une animation</div> : null;
  // eslint-disable-next-line @next/next/no-img-element
  if (isImage) return <img className="g4l-media" src={src} alt="" draggable={false} />;
  if (isVideo) return <video className="g4l-media" src={src} autoPlay muted loop={loop} playsInline />;
  if (failed) return editing ? <div className="g4l-media g4l-placeholder">Animation illisible (fichier .json Lottie attendu)</div> : null;
  return <div ref={ref} className="g4l-media g4l-lottie" />;
}
