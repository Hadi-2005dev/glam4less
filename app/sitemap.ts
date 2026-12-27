import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";
import { RESERVED_SLUGS, SYSTEM_PAGES } from "@/lib/site/defaults";
import { getPublishedContent } from "@/lib/site/server";

// Always the current products: otherwise the list stays as it was when the site was built
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://glam4lesslb.com";

  const { data: products } = await supabase.from("products").select("id");

  const productEntries: MetadataRoute.Sitemap = (products ?? []).map((p) => ({
    url: `${baseUrl}/product/${p.id}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  // pages made in the visual editor (FAQ, promos…)
  let pageEntries: MetadataRoute.Sitemap = [];
  try {
    const content = await getPublishedContent();
    pageEntries = Object.keys(content.pages)
      .filter((key) => !SYSTEM_PAGES.includes(key) && !RESERVED_SLUGS.includes(key) && /^[a-z0-9-]+$/.test(key))
      .map((key) => ({ url: `${baseUrl}/${key}`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.4 }));
  } catch {
    pageEntries = [];
  }

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/shipping`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    ...pageEntries,
    ...productEntries,
  ];
}
