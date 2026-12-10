"use client";

import Link from "next/link";
import { cssColor } from "@/lib/site/colors";
import { Footer } from "../Footer";
import { MainHeader, SimpleHeader } from "../SiteHeader";
import { NodesWithStyles } from "./RenderNodes";
import { useSite } from "./SiteProvider";

/** A page made of blocks (about, shipping, and pages created in the editor). */
export function PageView({ pageKey }: { pageKey: string }) {
  const { content, inEditor } = useSite();
  const page = content.pages[pageKey];

  if (!page) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-lg font-semibold text-foreground">{inEditor ? "Cette page n'existe plus." : "Page not found"}</p>
        <Link href="/" className="text-sm text-primary underline">
          {content.header.simple.backLabel}
        </Link>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-background flex flex-col"
      style={page.background ? { background: cssColor(page.background) } : undefined}
    >
      {page.header === "main" && <MainHeader />}
      {page.header === "simple" && <SimpleHeader />}
      <main className="flex-1">
        <NodesWithStyles nodes={page.sections} eagerFirst />
        {page.sections.length === 0 && inEditor && (
          <div className="px-4 py-10">
            <div className="g4l-empty-hint">Page vide — ajoutez une section avec le bouton « Ajouter »</div>
          </div>
        )}
      </main>
      {page.footer && <Footer />}
    </div>
  );
}
