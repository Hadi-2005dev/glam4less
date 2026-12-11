import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Product } from "../../components/product";
import { getPublishedContent } from "@/lib/site/server";
import ProductDetailClient from "./ProductDetailClient";

type Params = { id: string };

async function getProduct(id: string): Promise<Product | null> {
  const { data } = await supabase.from("products").select("*").eq("id", id).single();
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

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://glam4lesslb.com";
  const settings = content.settings;
  const variants = product.variants ?? [];
  const inStock = product.stock > 0 || variants.some((v) => v.stock > 0);
  const images = [product.image_url, ...variants.map((v) => v.image_url)].filter((u): u is string => !!u);
  // Delivery prices from the shop settings: Beirut ($3) and the other areas ($4).
  // Google gets the highest one so the price it shows is never below what the customer pays.
  const zoneFees = [settings.deliveryFee, ...(settings.deliveryZones ?? []).filter((z) => z.name.trim()).map((z) => z.fee)]
    .filter((f): f is number => typeof f === "number" && f >= 0);
  const fee = zoneFees.length ? Math.max(...zoneFees) : Number(settings.deliveryFee) || 0;
  const freeFrom = Number(settings.freeDeliveryThreshold) || 0;
  const shippingFee = freeFrom > 0 && product.price >= freeFrom ? 0 : fee;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description || product.title,
    image: images.length ? images : undefined,
    sku: product.id,
    url: `${baseUrl}/product/${product.id}`,
    category: product.category,
    offers: {
      "@type": "Offer",
      url: `${baseUrl}/product/${product.id}`,
      price: product.price,
      priceCurrency: "USD",
      itemCondition: "https://schema.org/NewCondition",
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: settings.siteName },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: shippingFee, currency: "USD" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "LB" },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
          transitTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: 4, unitCode: "DAY" },
        },
      },
      // Opened beauty products can't be returned (damaged / wrong items are replaced, see Shipping & Returns).
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "LB",
        returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
      },
    },
    // Only real reviews may be shown to Google, so nothing is sent while there are none.
    ...(product.reviews_count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.reviews_count,
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient product={product} />
    </>
  );
}
