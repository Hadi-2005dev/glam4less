// Server-side read of the published site content (cached, tagged so a
// publish from the editor refreshes it immediately).
import { cache } from "react";
import { normalizeContent } from "./normalize";
import type { SiteContent } from "./types";

export const SITE_CONTENT_TAG = "site-content";

export const getPublishedContent = cache(async (): Promise<SiteContent> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return normalizeContent(null);
  try {
    const res = await fetch(`${url}/rest/v1/site_content?id=eq.published&select=content`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "force-cache",
      next: { tags: [SITE_CONTENT_TAG], revalidate: 600 },
    });
    if (!res.ok) return normalizeContent(null);
    const rows = (await res.json()) as { content: unknown }[];
    return normalizeContent(rows?.[0]?.content ?? null);
  } catch {
    // Table not created yet, network issue... the site keeps its default look.
    return normalizeContent(null);
  }
});
