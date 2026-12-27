"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useFavorites } from "@/lib/favorites";
import { useCart } from "../../context/CartContext";
import { Footer } from "../Footer";
import type { Product } from "../product";
import { SimpleHeader } from "../SiteHeader";
import { useAllProducts } from "./CatalogContext";
import { ProductCard } from "./ProductCard";
import { T } from "./T";

export function FavoritesView() {
  const { products, loading } = useAllProducts();
  const { addToCart } = useCart();
  const ids = useFavorites();
  const byId = new Map(products.map((p) => [p.id, p]));
  const list = ids.map((id) => byId.get(id)).filter((p): p is Product => !!p);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SimpleHeader variant="brand" />
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-3.5 md:px-[30px] pt-7 pb-12">
        <h1 className="text-lg md:text-[27px] uppercase tracking-[0.22em] text-foreground mb-6">
          <T k="favorites.title" />
        </h1>
        {loading && ids.length > 0 ? (
          <p className="text-sm text-muted-foreground py-16 text-center"><T k="catalog.loading" /></p>
        ) : list.length ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {list.map((p) => (
              <ProductCard key={p.id} product={p} onAddToCart={addToCart} />
            ))}
          </div>
        ) : (
          <div className="py-16 text-center">
            <Heart size={36} strokeWidth={1.2} className="mx-auto mb-4 text-glam-accent" />
            <p className="font-medium text-foreground"><T k="favorites.emptyTitle" /></p>
            <p className="text-sm text-muted-foreground mt-1"><T k="favorites.emptyText" /></p>
            <Link href="/?category=All#products" className="inline-flex items-center h-12 px-7 mt-6 bg-primary text-primary-foreground text-sm font-semibold g4l-cta">
              <T k="favorites.shop" />
            </Link>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
