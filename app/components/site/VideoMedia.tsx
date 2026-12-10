"use client";

import type { Node } from "@/lib/site/types";
import { useSite } from "./SiteProvider";

export function youtubeId(url: string) {
  return /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(url)?.[1] ?? null;
}
export function vimeoId(url: string) {
  return /vimeo\.com\/(?:video\/)?(\d+)/.exec(url)?.[1] ?? null;
}

export function VideoMedia({ node }: { node: Node }) {
  const { editing } = useSite();
  const p = node.props as { src?: string; poster?: string; autoplay?: boolean; loop?: boolean; muted?: boolean; controls?: boolean };
  const src = (p.src ?? "").trim();
  const autoplay = p.autoplay !== false;
  const loop = p.loop !== false;
  const muted = p.muted !== false;
  const controls = !!p.controls;

  if (!src) return editing ? <div className="g4l-media g4l-placeholder">Choisissez une vidéo</div> : null;

  const yt = youtubeId(src);
  const vm = !yt ? vimeoId(src) : null;
  if (yt || vm) {
    const url = yt
      ? `https://www.youtube-nocookie.com/embed/${yt}?autoplay=${autoplay ? 1 : 0}&mute=${muted ? 1 : 0}&loop=${loop ? 1 : 0}&playlist=${yt}&controls=${controls ? 1 : 0}&playsinline=1&rel=0&modestbranding=1`
      : `https://player.vimeo.com/video/${vm}?autoplay=${autoplay ? 1 : 0}&muted=${muted ? 1 : 0}&loop=${loop ? 1 : 0}&controls=${controls ? 1 : 0}&background=${!controls ? 1 : 0}`;
    return (
      <>
        <iframe
          className="g4l-media g4l-embed"
          src={url}
          title="Video"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          loading="lazy"
        />
        {editing && <div className="g4l-iframe-shield" />}
      </>
    );
  }

  return (
    <video
      className="g4l-media"
      src={src}
      poster={p.poster || undefined}
      autoPlay={autoplay}
      muted={muted}
      loop={loop}
      controls={controls}
      playsInline
      preload="metadata"
    />
  );
}
