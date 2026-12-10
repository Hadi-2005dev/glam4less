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

/** Local tests (npm run dev on the computer or the Wi-Fi network) are not real visits. */
function isLocalHost(host: string) {
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]" ||
    host.endsWith(".local") ||
    /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(host)
  );
}

export function VisitTracker() {
  const pathname = usePathname();

  // Runs once per app load (not on every client-side navigation) so a
  // single site visit isn't counted once per page browsed. A visit is
  // only re-logged after VISIT_SESSION_MS has passed since the last one.
  useEffect(() => {
    if (pathname.startsWith("/admin") || pathname.startsWith("/login")) return;
    if (isLocalHost(window.location.hostname)) return;
    // Search engines and link previews run the page too: they are not visitors.
    if (navigator.webdriver || /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp|telegram|vercel/i.test(navigator.userAgent)) return;
    if (localStorage.getItem(STAFF_DEVICE_KEY)) return;

    let cancelled = false;

    async function trackVisit() {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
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
    }

    trackVisit();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
