"use client";

import { relatedProducts } from "@/lib/productRows";
import { useCart } from "../../context/CartContext";
import type { Product } from "../product";
import { useAllProducts } from "./CatalogContext";
import { ProductCard } from "./ProductCard";
import { ProductRow } from "./ProductRow";
import { T } from "./T";

/** "You may also like", at the bottom of a product page. */
export function RelatedProducts({ product }: { product: Product }) {
  const { products } = useAllProducts();
  const { addToCart } = useCart();
  const list = relatedProducts(product, products);
  if (!list.length) return null;
  return (
    <section className="max-w-5xl mx-auto pl-4 md:px-6 lg:px-10 pt-2 pb-28 md:pb-16">
      <h2 className="text-lg md:text-2xl uppercase tracking-[0.2em] text-foreground mb-5">
        <T k="product.related" />
      </h2>
      <ProductRow gap={20}>
        {list.map((p) => (
          <ProductCard key={p.id} product={p} onAddToCart={addToCart} />
        ))}
      </ProductRow>
    </section>
  );
}
