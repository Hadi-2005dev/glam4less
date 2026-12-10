"use client";

import { useEffect, useRef, useState } from "react";
import type { IntroSettings } from "@/lib/site/types";

const SEEN_KEY = "g4l_intro_seen";
const SOUND_SRC = "/intro/door.m4a";
// Timing matches the sound: the door rumble starts 0.9 s into the clip.
const DOOR_START = 900;
const FADE_START = 2500;
const DONE = 3100;

/**
 * Decides before the page paints whether the intro is shown, so the shop never flashes
 * underneath it. Not shown: inside the editor preview, on admin/login/order pages, to
 * bots, when the visitor asked for less motion, or a second time in the same visit.
 */
export const INTRO_SCRIPT = `try{var p=location.pathname;if(window.self===window.top&&!/^\\/(admin|login|order)(\\/|$)/.test(p)&&!sessionStorage.getItem("${SEEN_KEY}")&&!navigator.webdriver&&!/bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp|telegram|vercel/i.test(navigator.userAgent)&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("g4l-intro-on")}catch(e){}`;

type Phase = "idle" | "opening" | "fading" | "done";

function Poster({ intro }: { intro: IntroSettings }) {
  return (
    <div className="g4l-intro-scene">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={intro.image} alt="" className="g4l-intro-blur" draggable={false} />
      <div className="g4l-intro-stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={intro.image} alt="" className="g4l-intro-img" draggable={false} />
        {intro.topText.trim() && <div className="g4l-intro-top">{intro.topText}</div>}
        {[intro.ribbon1, intro.ribbon2].map((r, i) =>
          r[0].trim() || r[1].trim() ? (
            <div key={i} className={`g4l-rib g4l-rib-${i + 1}`}>
              <div className="g4l-rib-band">
                <span>{r[0]}</span>
                <span>{r[1]}</span>
              </div>
            </div>
          ) : null,
        )}
      </div>
    </div>
  );
}

export function Intro({ intro }: { intro: IntroSettings }) {
  const [phase, setPhase] = useState<Phase>("idle");
  // The sound is decoded in advance so it starts at the exact moment of the tap
  // (a plain <audio> tag can lag by a second or more and fall out of step with the doors).
  const sound = useRef<{ ctx?: AudioContext; buffer?: AudioBuffer; src?: AudioBufferSourceNode }>({});
  const timers = useRef<number[]>([]);
  const started = useRef(false);

  const finish = () => {
    document.documentElement.classList.remove("g4l-intro-on");
    setPhase("done");
  };

  const open = (withSound: boolean) => {
    if (started.current) return;
    started.current = true;
    const { ctx, buffer } = sound.current;
    if (withSound && ctx && buffer) {
      // must start inside the tap itself, or phones refuse to play it
      try {
        ctx.resume();
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.start();
        sound.current.src = src;
      } catch {}
    }
    setPhase("opening");
    timers.current.push(
      window.setTimeout(() => setPhase("fading"), FADE_START),
      window.setTimeout(finish, DONE),
    );
  };

  const skip = () => {
    started.current = true;
    timers.current.forEach(clearTimeout);
    try {
      sound.current.src?.stop();
    } catch {}
    setPhase("fading");
    timers.current.push(window.setTimeout(finish, 350));
  };

  useEffect(() => {
    // not shown on this visit: the overlay stays hidden by the stylesheet
    if (!document.documentElement.classList.contains("g4l-intro-on")) return;
    if (intro.sound) {
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctx();
        sound.current.ctx = ctx;
        fetch(SOUND_SRC)
          .then((r) => r.arrayBuffer())
          .then((b) => ctx.decodeAudioData(b))
          .then((buffer) => (sound.current.buffer = buffer))
          .catch(() => {});
      } catch {}
    }
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {}
    const t = window.setTimeout(() => open(false), intro.autoOpen * 1000);
    timers.current.push(t);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && skip();
    window.addEventListener("keydown", onKey);
    const list = timers.current;
    return () => {
      list.forEach(clearTimeout);
      window.removeEventListener("keydown", onKey);
    };
    // runs once, when the page first loads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className="g4l-intro"
      data-phase={phase}
      role="dialog"
      aria-label={[intro.ribbon1[0], intro.ribbon1[1]].filter(Boolean).join(" · ") || "Welcome"}
      onClick={() => open(true)}
      style={{ ["--g4l-door-delay" as string]: `${DOOR_START}ms` }}
    >
      <div className="g4l-intro-glow" />
      <div className="g4l-door g4l-door-l">
        <Poster intro={intro} />
      </div>
      <div className="g4l-door g4l-door-r">
        <Poster intro={intro} />
      </div>
      <div className="g4l-intro-seam" />
      {intro.hint.trim() && <div className="g4l-intro-hint">{intro.hint}</div>}
      <button
        type="button"
        className="g4l-intro-skip"
        onClick={(e) => {
          e.stopPropagation();
          skip();
        }}
      >
        Skip ✕
      </button>
    </div>
  );
}
