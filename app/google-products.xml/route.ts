// The whole catalogue as a product feed for Google Merchant Center
// (https://glam4lesslb.com/google-products.xml). Merchant Center reads it once a day.
// Prices, stock, brand and delivery follow the same rules as the product page: Google
// refuses products whose feed and page do not say the same thing.
import { supabase } from "@/lib/supabase";
import { getPublishedContent } from "@/lib/site/server";
import { brandFromTitle } from "@/lib/brands";
import type { Product } from "../components/product";

// Always the current products, never a copy made when the site was built
export const dynamic = "force-dynamic";

const xml = (value: string) =>
  value
    // characters XML does not allow (they sometimes come with pasted text)
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const tag = (name: string, value: string) => `<g:${name}>${xml(value)}</g:${name}>`;
const usd = (amount: number) => `${amount.toFixed(2)} USD`;
/** Google's length limits, counted in whole characters so an emoji is never cut in two */
const cut = (value: string, max: number) => [...value].slice(0, max).join("");

export async function GET() {
  const [{ data, error }, content] = await Promise.all([
    supabase.from("products").select("*").order("id"),
    getPublishedContent(),
  ]);

  // An error, not an empty list: with an empty list Google would remove every product.
  if (error || !data) {
    return new Response("Products unavailable, try again later", {
      status: 503,
      headers: { "Cache-Control": "no-store", "Retry-After": "600" },
    });
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://glam4lesslb.com";
  const { siteName, deliveryFee, freeDeliveryThreshold, deliveryZones } = content.settings;

  // Google takes one delivery price for all of Lebanon: the highest one, so that nobody pays
  // more than announced. When no price is set outside Beirut (confirmed on WhatsApp), no price
  // is sent and the delivery settings of Merchant Center apply.
  const outsideFees = deliveryZones
    .filter((z) => z.name.trim())
    .map((z) => z.fee)
    .filter((f): f is number => typeof f === "number");
  const lebanonFee = outsideFees.length ? Math.max(deliveryFee, ...outsideFees) : null;

  const items = (data as Product[])
    // Google requires a name, a price and a photo
    .filter((p) => p.title?.trim() && Number(p.price) > 0 && p.image_url)
    .map((p) => {
      const price = Number(p.price);
      const oldPrice = Number(p.original_price ?? 0);
      const brand = p.brand?.trim() || brandFromTitle(p.title);
      const inStock = p.stock > 0 || (p.variants ?? []).some((v) => v.stock > 0);
      const free = freeDeliveryThreshold > 0 && price >= freeDeliveryThreshold;
      const fee = free ? 0 : lebanonFee;

      return [
        "<item>",
        tag("id", p.id),
        tag("title", cut(p.title.trim(), 150)),
        tag("description", cut(p.description?.trim() || p.title.trim(), 5000)),
        tag("link", `${site}/product/${p.id}`),
        tag("image_link", new URL(p.image_url, site).href),
        // Google takes up to 10 more photos
        ...(p.images ?? []).filter(Boolean).slice(0, 10).map((src) => tag("additional_image_link", new URL(src, site).href)),
        tag("availability", inStock ? "in_stock" : "out_of_stock"),
        ...(oldPrice > price ? [tag("price", usd(oldPrice)), tag("sale_price", usd(price))] : [tag("price", usd(price))]),
        tag("condition", "new"),
        ...(brand ? [tag("brand", brand)] : []),
        ...(p.category ? [tag("product_type", p.category)] : []),
        ...(fee !== null
          ? [
              "<g:shipping>",
              tag("country", "LB"),
              tag("price", usd(fee)),
              // 0 + 2 to 4 days = the "2–4 days" of the site
              tag("min_handling_time", "0"),
              tag("max_handling_time", "0"),
              tag("min_transit_time", "2"),
              tag("max_transit_time", "4"),
              "</g:shipping>",
            ]
          : []),
        "</item>",
      ].join("\n");
    });

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    "<channel>",
    `<title>${xml(siteName)}</title>`,
    `<link>${xml(site)}</link>`,
    `<description>${xml(siteName)} products</description>`,
    ...items,
    "</channel>",
    "</rss>",
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=300" },
  });
}
