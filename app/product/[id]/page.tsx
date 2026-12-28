import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Product } from "../../components/product";
import { getPublishedContent } from "@/lib/site/server";
import { brandFromTitle } from "@/lib/brands";
import ProductDetailClient from "./ProductDetailClient";

type Params = { id: string };

// Product pages are kept ready for 5 minutes, so a tap on a product opens it at once instead of
// waiting for the server. The page then checks the price and stock live (ProductDetailClient).
export const revalidate = 300;

// None at build time: each page is made on its first visit, then kept
export function generateStaticParams(): Params[] {
  return [];
}

async function getProduct(id: string): Promise<Product | null> {
  const { data, error } = await supabase.from("products").select("*").eq("id", id).single();
  // PGRST116 = no such product, 22P02 = not a valid id. Anything else is a passing problem: it must
  // not be kept as "product not found", the last good page stays instead.
  if (error && error.code !== "PGRST116" && error.code !== "22P02") throw new Error(error.message);
  return data;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { id } = await params;
  const [product, content] = await Promise.all([getProduct(id), getPublishedContent()]);
  const site = content.settings.siteName;

  if (!product) {
    return { title: `Product not found — ${site}` };
  }

  return {
    title: `${product.title} — ${site}`,
    description: product.description,
    alternates: { canonical: `/product/${id}` },
    openGraph: {
      title: `${product.title} — ${site}`,
      description: product.description,
      images: product.image_url ? [product.image_url] : [],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { id } = await params;
  const [product, content] = await Promise.all([getProduct(id), getPublishedContent()]);

  if (!product) notFound();

  const { deliveryFee, freeDeliveryThreshold, deliveryZones } = content.settings;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://glam4lesslb.com";
  // The brand typed in the admin, else the one read from the product name
  const brand = product.brand?.trim() || brandFromTitle(product.title);
  const inStock = product.stock > 0 || (product.variants ?? []).some((v) => v.stock > 0);
  // Delivery prices from the editor: Beirut, and the rest of Lebanon (the highest price set for
  // the other areas). Free from the threshold everywhere; 2 to 4 days in all, as on the
  // Shipping & Returns page. When no price is set for the other areas (confirmed on WhatsApp),
  // nothing is claimed for them rather than the Beirut price.
  const outsideFees = deliveryZones
    .filter((z) => z.name.trim())
    .map((z) => z.fee)
    .filter((f): f is number => typeof f === "number");
  const outsideFee = outsideFees.length ? Math.max(...outsideFees) : null;
  const free = freeDeliveryThreshold > 0 && product.price >= freeDeliveryThreshold;
  const shipping = (regions: string[], fee: number) => ({
    "@type": "OfferShippingDetails",
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "LB", addressRegion: regions },
    shippingRate: { "@type": "MonetaryAmount", value: free ? 0 : fee, currency: "USD" },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      // Handling + transit = what Google shows: 0 + 2 to 4 = the "2–4 days" of the site
      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 0, unitCode: "DAY" },
      transitTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: 4, unitCode: "DAY" },
    },
  });
  // Lebanon's governorates (ISO 3166-2:LB): Beirut, then all the others
  const shippingDetails = [
    shipping(["LB-BA"], deliveryFee),
    ...(outsideFee !== null ? [shipping(["LB-JL", "LB-AS", "LB-AK", "LB-JA", "LB-NA", "LB-BI", "LB-BH"], outsideFee)] : []),
  ];
  // As written on the Shipping & Returns page: opened products cannot be returned; only a
  // damaged, wrong or faulty order, reported within 24 hours of delivery, is replaced or
  // refunded, at no cost to the customer. The delivery driver picks the item up: "by mail" is
  // Google's word for a parcel that travels back (the others are "in store" and "kiosk").
  const returnPolicy = {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "LB",
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: 1,
    itemCondition: "https://schema.org/DamagedCondition",
    refundType: "https://schema.org/FullRefund",
    returnFees: "https://schema.org/FreeReturn",
    returnMethod: "https://schema.org/ReturnByMail",
    merchantReturnLink: `${site}/shipping`,
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: product.images?.length ? [product.image_url, ...product.images] : product.image_url,
    category: product.category,
    ...(brand ? { brand: { "@type": "Brand", name: brand } } : {}),
    offers: {
      "@type": "Offer",
      url: `${site}/product/${id}`,
      price: product.price,
      priceCurrency: "USD",
      itemCondition: "https://schema.org/NewCondition",
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      shippingDetails,
      hasMerchantReturnPolicy: returnPolicy,
    },
    // No rating is sent: the stars are decoration, not real customer reviews, and Google
    // penalises ratings that do not come from real reviews.
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient key={product.id} product={product} />
    </>
  );
}
