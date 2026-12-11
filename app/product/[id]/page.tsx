import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Product } from "../../components/product";
import { getPublishedContent } from "@/lib/site/server";
import { brandFromTitle } from "@/lib/brands";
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

  const { deliveryFee, freeDeliveryThreshold } = content.settings;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://glam4lesslb.com";
  const brand = brandFromTitle(product.title);
  const inStock = product.stock > 0 || (product.variants ?? []).some((v) => v.stock > 0);
  // Delivery in Lebanon: the Beirut price (other areas are confirmed on WhatsApp),
  // free from the threshold, 2 to 4 business days, as told to the customer at checkout.
  const shippingDetails = {
    "@type": "OfferShippingDetails",
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "LB" },
    shippingRate: {
      "@type": "MonetaryAmount",
      value: freeDeliveryThreshold > 0 && product.price >= freeDeliveryThreshold ? 0 : deliveryFee,
      currency: "USD",
    },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
      transitTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: 4, unitCode: "DAY" },
    },
  };
  // As written on the Shipping & Returns page: opened products cannot be returned; a damaged,
  // wrong or faulty order is replaced or refunded when reported within 24 hours of delivery.
  const returnPolicy = {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "LB",
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: 1,
    returnFees: "https://schema.org/FreeReturn",
    merchantReturnLink: `${site}/shipping`,
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: product.image_url,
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient product={product} />
    </>
  );
}
