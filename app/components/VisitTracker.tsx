"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

const LAST_VISIT_KEY = "g4l_last_visit_at";
const STAFF_DEVICE_KEY = "g4l_staff_device";
const VISIT_SESSION_MS = 30 * 60 * 1000;

/** Called once someone logs into the admin: this device is never counted again, even after logging out. */
export function markStaffDevice() {
  try {
    localStorage.setItem(STAFF_DEVICE_KEY, "1");
  } catch {
    // private mode / storage blocked — the login check below still applies
  }
}

/** Local tests (npm run dev on the computer or the Wi-Fi network) and Vercel test links are not real visits. */
function isTestHost(host: string) {
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]" ||
    host.endsWith(".local") ||
    host.endsWith(".vercel.app") ||
    /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(host)
  );
}

// Search engines, link previews and site checkers. The browsers inside Instagram, Facebook,
// TikTok, Telegram or the Google app are real people: they must not match.
const ROBOTS =
  /bot|crawl|spider|slurp|preview|lighthouse|headless|googleother|google-|mediapartners|feedfetcher|facebookexternalhit|facebookcatalog|meta-external|whatsapp\/|vercel/i;

function isRobot() {
  // "Cubot" is a brand of phones
  return navigator.webdriver || ROBOTS.test(navigator.userAgent.replace(/cubot/gi, ""));
}

// Touching, scrolling, clicking or typing: robots only load the page
const HUMAN_EVENTS = ["pointerdown", "touchstart", "wheel", "keydown"] as const;

export function VisitTracker() {
  const pathname = usePathname();

  // Runs once per app load (not on every client-side navigation) so a
  // single site visit isn't counted once per page browsed. A visit is
  // only re-logged after VISIT_SESSION_MS has passed since the last one.
  useEffect(() => {
    if (pathname.startsWith("/admin") || pathname.startsWith("/login")) return;
    if (isTestHost(window.location.hostname) || isRobot()) return;

    const stop = () => HUMAN_EVENTS.forEach((name) => window.removeEventListener(name, onHuman, true));

    // Counted at the first real gesture, not when the page opens
    function onHuman(e: Event) {
      if (!e.isTrusted) return; // made by a script
      stop();
      void trackVisit();
    }

    async function trackVisit() {
      try {
        if (localStorage.getItem(STAFF_DEVICE_KEY)) return;
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          // don't count logged-in admins, and remember this device for later
          markStaffDevice();
          return;
        }

        const lastVisit = Number(localStorage.getItem(LAST_VISIT_KEY) || 0);
        if (Date.now() - lastVisit < VISIT_SESSION_MS) return;

        localStorage.setItem(LAST_VISIT_KEY, String(Date.now()));
        const { error } = await supabase.from("page_views").insert({ path: pathname });
        if (error) console.error("Failed to log page view:", error);
      } catch {
        // storage blocked: this visit can't be told apart from the next one, so it isn't counted
      }
    }

    HUMAN_EVENTS.forEach((name) => window.addEventListener(name, onHuman, { capture: true, passive: true }));
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
