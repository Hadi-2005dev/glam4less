import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { RESERVED_SLUGS, SYSTEM_PAGES } from "@/lib/site/defaults";
import { getPublishedContent } from "@/lib/site/server";
import { PageView } from "../components/site/PageView";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const content = await getPublishedContent();
  const page = content.pages[slug];
  if (!page) return { title: content.settings.siteName };
  return { title: page.title || content.settings.siteName, description: page.description || undefined, alternates: { canonical: `/${slug}` } };
}

/** Pages created in the visual editor (e.g. /promo). */
export default async function CustomPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  if (SYSTEM_PAGES.includes(slug) || RESERVED_SLUGS.includes(slug) || !/^[a-z0-9-]+$/.test(slug)) notFound();
  const content = await getPublishedContent();
  if (!content.pages[slug]) {
    // Not published yet: only the signed-in admin can preview it (inside the editor).
    const jar = await cookies();
    const signedIn = jar.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
    if (!signedIn) notFound();
  }
  return <PageView pageKey={slug} />;
}
