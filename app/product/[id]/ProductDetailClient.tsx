"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { ProductDetail, type Product } from "../../components/product";
import { Footer } from "../../components/Footer";
import { RelatedProducts } from "../../components/site/RelatedProducts";
import { SimpleHeader } from "../../components/SiteHeader";
import { useCart } from "../../context/CartContext";

export default function ProductDetailClient({ product: saved }: { product: Product }) {
  // The page may be a few minutes old: show it at once, then bring in the current price and stock.
  const [product, setProduct] = useState(saved);
  useEffect(() => {
    let active = true;
    supabase
      .from("products")
      .select("*")
      .eq("id", saved.id)
      .maybeSingle()
      .then(({ data }) => {
        if (active && data) setProduct(data as Product);
      });
    return () => {
      active = false;
    };
  }, [saved.id]);

  const router = useRouter();
  const { addToCart } = useCart();

  // Prefer a real browser back-navigation so the catalog is restored with
  // the same category filter and scroll position the user left it at.
  // Falls back to a fresh "/" when there's no in-app history (e.g. the
  // product page was opened directly from a shared link).
  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SimpleHeader variant="brand" />

      <div className="flex-1">
        <ProductDetail
          product={product}
          onBack={handleBack}
          onAddToCart={addToCart}
        />
        <RelatedProducts product={product} />
      </div>

      <Footer />
    </div>
  );
}
