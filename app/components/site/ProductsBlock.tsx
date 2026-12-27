"use client";

import { useContext } from "react";
import { Pencil } from "lucide-react";
import type { Node } from "@/lib/site/types";
import { useCart } from "../../context/CartContext";
import type { Product } from "../product";
import { CatalogContext, useAllProducts } from "./CatalogContext";
import { FilterBar } from "./CatalogFilters";
import { rowProducts, type ProductSource } from "@/lib/productRows";
import { ProductCard } from "./ProductCard";
import { ProductRow } from "./ProductRow";
import { useSite } from "./SiteProvider";
import { T } from "./T";

type ProductsProps = {
  source?: ProductSource;
  /** "row" = one line that slides sideways */
  layout?: "grid" | "row";
  /** source "under": products cheaper than this */
  maxPrice?: number;
  columnsDesktop?: number;
  columnsMobile?: number;
  gap?: number;
  category?: string;
  limit?: number;
  showCount?: boolean;
  /** Not enough products of that kind? Fill the row up with other products (in stock first). */
  fill?: boolean;
};

export function ProductsBlock({ node }: { node: Node }) {
  const p = node.props as ProductsProps;
  const { editing, postToEditor } = useSite();
  const catalog = useContext(CatalogContext);
  const { products, loading } = useAllProducts();
  const { addToCart } = useCart();
  const source = p.source ?? "catalog";

  let list: Product[];
  const row = p.layout === "row" && source !== "catalog";
  if (source === "catalog") list = catalog ? catalog.filtered : products;
  else if (row || source === "under") list = rowProducts(products, p);
  else if (source === "bestsellers") list = products.filter((x) => x.is_bestseller);
  else if (source === "new") list = products.filter((x) => x.is_new);
  else if (source === "sale") list = products.filter((x) => !!x.original_price);
  else if (source === "category") list = products.filter((x) => x.category === p.category);
  else list = products;
  const limit = Number(p.limit) || 0;
  if (limit > 0 && source !== "catalog") list = list.slice(0, limit);
  if (p.fill && limit > 0 && source !== "catalog" && source !== "all" && list.length < limit) {
    const taken = new Set(list.map((x) => x.id));
    const inStock = (x: Product) => x.stock > 0 || (x.variants ?? []).some((v) => v.stock > 0);
    const others = products.filter((x) => !taken.has(x.id));
    list = [...list, ...others.filter(inStock), ...others.filter((x) => !inStock(x))].slice(0, limit);
  }

  const category = source === "catalog" ? catalog?.category ?? "All" : source === "category" ? p.category ?? "" : "All";
  const n = list.length;
  const countText = (
    <>
      {n} {n === 1 ? <T k="catalog.productOne" /> : <T k="catalog.productMany" />}{" "}
      {category !== "All" && source === "catalog" ? <T k="catalog.inCategory" vars={{ category }} /> : <T k="catalog.acrossAll" />}
    </>
  );

  const cards = list.map((product) =>
    editing ? (
      // Products come from the catalog, not from the page design: in the editor each
      // card gets a button that opens the product's own form (photos, price, stock...).
      <div key={product.id} className="relative h-full">
        <ProductCard product={product} onAddToCart={addToCart} />
        <button
          type="button"
          className="g4l-ov-ui absolute top-2 left-2 z-20 inline-flex items-center gap-1 rounded-full bg-rose-600 text-white text-[11px] font-semibold px-2.5 py-1.5 shadow-md hover:bg-rose-700"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            postToEditor({ type: "g4l:product", id: String(product.id) });
          }}
        >
          <Pencil size={12} /> Modifier
        </button>
      </div>
    ) : (
      <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
    ),
  );

  return (
    <>
      {source === "catalog" && catalog ? (
        <FilterBar countText={p.showCount !== false && !loading ? countText : undefined} />
      ) : (
        p.showCount !== false &&
        source === "catalog" && (
          <div className="g4l-count mb-3">
            <p className="text-xs text-muted-foreground">{countText}</p>
          </div>
        )
      )}
      {row && n > 0 ? (
        <ProductRow columnsDesktop={Number(p.columnsDesktop) || 4} columnsMobile={Number(p.columnsMobile) || 2} gap={Number(p.gap ?? 24)}>
          {cards}
        </ProductRow>
      ) : (
        <div className="g4l-grid">
          {cards}
          {n === 0 && !loading && (
            <div className="col-span-full text-center py-20">
              <p className="text-3xl mb-3">🔍</p>
              <p className="text-muted-foreground font-medium">
                <T k="catalog.emptyTitle" />
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {editing && source !== "catalog" ? "Aucun produit ne correspond à ce choix pour l'instant." : <T k="catalog.emptyText" />}
              </p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
