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
 * It also unlocks the sound on the first tap, even a tap made before the page has
 * finished starting (the component then opens the doors as soon as it is ready).
 */
export const INTRO_SCRIPT = `try{var p=location.pathname;if(window.self===window.top&&!/^\\/(admin|login|order)(\\/|$)/.test(p)&&!sessionStorage.getItem("${SEEN_KEY}")&&!navigator.webdriver&&!/bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp|telegram|vercel/i.test(navigator.userAgent)&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("g4l-intro-on");document.addEventListener("click",function(){if(window.__g4lIntroCtx||!document.documentElement.classList.contains("g4l-intro-on"))return;window.__g4lIntroTap=1;try{var C=window.AudioContext||window.webkitAudioContext;window.__g4lIntroCtx=new C();window.__g4lIntroCtx.resume()}catch(e){}},true)}catch(e){}`;

const now = () => performance.now();

type Phase = "idle" | "opening" | "fading" | "done";

/**
 * Most of the door sound is deep bass (under 200 Hz) that phone and laptop speakers
 * cannot play, so it was almost silent there. This removes the unplayable rumble,
 * lifts the "clack" and the sparkles, and makes the whole thing louder without clipping
 * (audible level about 16 dB higher).
 */
function speakerChain(ctx: AudioContext): AudioNode {
  const filter = (type: BiquadFilterType, freq: number, gain = 0, q = 0.7) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.gain.value = gain;
    f.Q.value = q;
    return f;
  };
  const boost = ctx.createGain();
  boost.gain.value = 4;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.15;
  const first = filter("highpass", 110);
  first
    .connect(filter("peaking", 180, 4, 1))
    .connect(filter("peaking", 1200, 9, 0.6))
    .connect(filter("highshelf", 3500, 8))
    .connect(boost)
    .connect(limiter)
    .connect(ctx.destination);
  return first;
}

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

/** `preview`: played on request in the editor (always shown, not remembered as seen). */
export function Intro({ intro, preview = false, onDone }: { intro: IntroSettings; preview?: boolean; onDone?: () => void }) {
  const [phase, setPhase] = useState<Phase>("idle");
  // The sound is decoded in advance so it starts at the exact moment of the tap
  // (a plain <audio> tag can lag by a second or more and fall out of step with the doors).
  const sound = useRef<{ ctx?: AudioContext; buffer?: AudioBuffer; src?: AudioBufferSourceNode; tappedAt?: number }>({});
  const timers = useRef<number[]>([]);
  const started = useRef(false);

  const onClass = preview ? "g4l-intro-preview" : "g4l-intro-on";

  const finish = () => {
    document.documentElement.classList.remove(onClass);
    setPhase("done");
    onDone?.();
  };

  const open = (withSound: boolean) => {
    if (started.current) return;
    started.current = true;
    const { ctx } = sound.current;
    if (withSound && ctx) {
      // the sound has to be unlocked inside the tap itself, or phones refuse to play it
      ctx.resume().catch(() => {});
      sound.current.tappedAt = now();
      playSound(); // if it is still loading, it starts as soon as it arrives
    }
    setPhase("opening");
    timers.current.push(
      window.setTimeout(() => setPhase("fading"), FADE_START),
      window.setTimeout(finish, DONE),
    );
  };

  /** Plays the door sound, in step with the doors even if it finished loading after the tap. */
  const playSound = () => {
    const { ctx, buffer, tappedAt, src: playing } = sound.current;
    if (!ctx || !buffer || tappedAt === undefined || playing) return;
    const late = (now() - tappedAt) / 1000;
    if (late > 1.5) return; // the doors are already open: better silent than out of step
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      // the built-in door clip needs the speaker fix; an uploaded sound is played as it is
      if (intro.soundUrl) src.connect(ctx.destination);
      else src.connect(speakerChain(ctx));
      src.start(0, late);
      sound.current.src = src;
    } catch {}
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
    if (preview) document.documentElement.classList.add(onClass);
    else if (!document.documentElement.classList.contains("g4l-intro-on")) return;
    if (intro.sound) {
      try {
        const w = window as unknown as { __g4lIntroCtx?: AudioContext; webkitAudioContext?: typeof AudioContext };
        const Ctx = window.AudioContext || w.webkitAudioContext;
        const ctx = w.__g4lIntroCtx ?? new Ctx();
        w.__g4lIntroCtx = ctx;
        sound.current.ctx = ctx;
        fetch(intro.soundUrl || SOUND_SRC)
          .then((r) => r.arrayBuffer())
          .then((b) => ctx.decodeAudioData(b))
          .then((buffer) => {
            sound.current.buffer = buffer;
            playSound();
          })
          .catch(() => {});
      } catch {}
    }
    try {
      if (!preview) sessionStorage.setItem(SEEN_KEY, "1");
    } catch {}
    if ((window as unknown as { __g4lIntroTap?: number }).__g4lIntroTap) {
      open(true); // tapped while the page was still starting
    } else if (intro.autoOpen > 0) {
      timers.current.push(window.setTimeout(() => open(false), intro.autoOpen * 1000));
    }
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
      // g4l-ov-ui: in the editor preview, taps reach the animation instead of selecting the page
      className="g4l-intro g4l-ov-ui"
      data-phase={phase}
      data-style={intro.style}
      data-preview={preview ? "" : undefined}
      data-rib={intro.ribbonColor}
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
