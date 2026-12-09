"use server";

import { cookies } from "next/headers";
import { updateTag } from "next/cache";
import { createServerClient } from "@supabase/ssr";
import { normalizeContent } from "@/lib/site/normalize";
import { SITE_CONTENT_TAG } from "@/lib/site/server";

const HISTORY_KEEP = 40;

type Result = { ok: true; publishedAt: string } | { ok: false; error: string };

async function supabaseForRequest() {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return jar.getAll();
      },
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Cookies cannot always be written here; the session refresh can wait.
        }
      },
    },
  });
}

/**
 * Publishes the saved draft: visitors see it right away. A copy is kept in the
 * history so an earlier version can be restored.
 */
export async function publishSite(note?: string): Promise<Result> {
  const supabase = await supabaseForRequest();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Vous n'êtes plus connectée. Reconnectez-vous puis réessayez." };

  const { data: draft, error: readError } = await supabase
    .from("site_content")
    .select("content")
    .eq("id", "draft")
    .maybeSingle();
  if (readError) return { ok: false, error: readError.message };
  if (!draft) return { ok: false, error: "Aucun brouillon enregistré à publier." };

  const content = normalizeContent(draft.content);
  const publishedAt = new Date().toISOString();

  const { error: writeError } = await supabase
    .from("site_content")
    .upsert({ id: "published", content, updated_at: publishedAt });
  if (writeError) return { ok: false, error: writeError.message };

  const { error: historyError } = await supabase
    .from("site_content_history")
    .insert({ content, note: note?.slice(0, 200) || null });
  if (!historyError) {
    const { data: old } = await supabase
      .from("site_content_history")
      .select("id")
      .order("id", { ascending: false })
      .range(HISTORY_KEEP, HISTORY_KEEP + 200);
    if (old?.length) {
      await supabase
        .from("site_content_history")
        .delete()
        .in(
          "id",
          old.map((r: { id: number }) => r.id)
        );
    }
  }

  updateTag(SITE_CONTENT_TAG);
  return { ok: true, publishedAt };
}
