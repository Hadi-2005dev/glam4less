// Which products go in the rows of the home page and under "You may also like".
import { brandKey, brandOf } from "./catalogFilters";
import type { Product } from "@/app/components/product";

export type ProductSource = "catalog" | "bestsellers" | "new" | "sale" | "under" | "category" | "all";

const inStock = (p: Product) => p.stock > 0 || (p.variants ?? []).some((v) => v.stock > 0);
const inStockFirst = (list: Product[]) => [...list.filter(inStock), ...list.filter((p) => !inStock(p))];
const discount = (p: Product) => (p.original_price && p.original_price > p.price ? 1 - p.price / p.original_price : 0);

/** The products of a sliding row: what can be bought first, sales with the biggest discount first. */
export function rowProducts(products: Product[], p: { source?: string; category?: string; maxPrice?: number; limit?: number }): Product[] {
  let list: Product[];
  if (p.source === "bestsellers") list = products.filter((x) => x.is_bestseller);
  else if (p.source === "new") list = products.filter((x) => x.is_new);
  else if (p.source === "sale") list = products.filter((x) => discount(x) > 0).sort((a, b) => discount(b) - discount(a));
  else if (p.source === "under") {
    const max = Number(p.maxPrice) || 10;
    list = products.filter((x) => x.price < max).sort((a, b) => Number(b.is_bestseller) - Number(a.is_bestseller));
  } else if (p.source === "category") list = products.filter((x) => x.category === p.category);
  else list = products;
  list = inStockFirst(list);
  const limit = Number(p.limit) || 0;
  return limit > 0 ? list.slice(0, limit) : list;
}

/** Same kind of product first, then same brand; never the product itself nor a sold out one. */
export function relatedProducts(product: Product, products: Product[], limit = 10): Product[] {
  const brand = brandOf(product);
  const key = brand ? brandKey(brand) : null;
  const score = (p: Product) => {
    const b = brandOf(p);
    return (p.category === product.category ? 4 : 0) + (key && b && brandKey(b) === key ? 3 : 0) + (p.is_bestseller ? 1 : 0);
  };
  return products
    .filter((p) => p.id !== product.id && inStock(p))
    .map((p) => ({ p, s: score(p) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.p);
}
