"use client";

import { useEffect } from "react";

/** Starts entrance animations ([data-anim]) when elements scroll into view. */
export function AnimationObserver() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      document.documentElement.classList.remove("g4l-anim");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("anim-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
    );
    let queued = false;
    const scan = () => {
      queued = false;
      document.querySelectorAll("[data-anim]:not(.anim-in)").forEach((el) => io.observe(el));
    };
    scan();
    const mo = new MutationObserver(() => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(scan);
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-anim"] });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
  return null;
}
