// Filters and sorting of the shop. They live in the address ("/?category=LIPS&brand=nyx&price=0-10"),
// so opening a product and coming back keeps them, and a filtered list can be shared.
import { brandFromTitle } from "./brands";
import type { Product } from "@/app/components/product";

export const SORTS = ["priceAsc", "priceDesc", "discount"] as const;
export type Sort = (typeof SORTS)[number];

/** Price ranges: from (included) to (excluded) */
export const PRICE_RANGES: { key: string; min: number; max: number }[] = [
  { key: "0-10", min: 0, max: 10 },
  { key: "10-20", min: 10, max: 20 },
  { key: "20-30", min: 20, max: 30 },
  { key: "30+", min: 30, max: Infinity },
];

export const FLAGS = ["sale", "new", "best", "stock"] as const;
export type Flag = (typeof FLAGS)[number];

export type Filters = { brands: string[]; prices: string[]; flags: Flag[]; sort: Sort | null };
export const NO_FILTERS: Filters = { brands: [], prices: [], flags: [], sort: null };

/** The brand typed in the admin, else the one read from the product name */
export const brandOf = (p: Product) => p.brand?.trim() || brandFromTitle(p.title);
/** "e.l.f." and "ELF", "Kayali" and "KAYALI" are the same brand */
export const brandKey = (brand: string) => brand.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

const inStock = (p: Product) => p.stock > 0 || (p.variants ?? []).some((v) => v.stock > 0);
const onSale = (p: Product) => !!p.original_price && p.original_price > p.price;
const discount = (p: Product) => (onSale(p) ? 1 - p.price / p.original_price! : 0);

const FLAG_TEST: Record<Flag, (p: Product) => boolean> = {
  sale: onSale,
  new: (p) => p.is_new,
  best: (p) => p.is_bestseller,
  stock: inStock,
};
export const hasFlag = (p: Product, flag: Flag) => FLAG_TEST[flag](p);
export const inRange = (p: Product, key: string) => {
  const r = PRICE_RANGES.find((x) => x.key === key);
  return !!r && p.price >= r.min && p.price < r.max;
};

export function readFilters(params: { get(name: string): string | null }): Filters {
  const list = (name: string) => (params.get(name) ?? "").split(",").filter(Boolean);
  return {
    brands: list("brand"),
    prices: list("price").filter((k) => PRICE_RANGES.some((r) => r.key === k)),
    flags: list("only").filter((f): f is Flag => (FLAGS as readonly string[]).includes(f)),
    sort: SORTS.find((s) => s === params.get("sort")) ?? null,
  };
}

export function writeFilters(params: URLSearchParams, f: Filters) {
  const set = (name: string, value: string) => (value ? params.set(name, value) : params.delete(name));
  set("brand", f.brands.join(","));
  set("price", f.prices.join(","));
  set("only", f.flags.join(","));
  set("sort", f.sort ?? "");
}

export const countFilters = (f: Filters) => f.brands.length + f.prices.length + f.flags.length + (f.sort ? 1 : 0);

export function applyFilters(products: Product[], f: Filters): Product[] {
  const list = products.filter((p) => {
    if (f.brands.length) {
      const brand = brandOf(p);
      if (!brand || !f.brands.includes(brandKey(brand))) return false;
    }
    if (f.prices.length && !f.prices.some((k) => inRange(p, k))) return false;
    return f.flags.every((flag) => hasFlag(p, flag));
  });
  if (f.sort === "priceAsc") list.sort((a, b) => a.price - b.price);
  if (f.sort === "priceDesc") list.sort((a, b) => b.price - a.price);
  if (f.sort === "discount") list.sort((a, b) => discount(b) - discount(a));
  return list;
}

/** The brands of these products, most products first */
export function brandsIn(products: Product[]): { key: string; label: string; count: number }[] {
  const map = new Map<string, { key: string; label: string; count: number }>();
  for (const p of products) {
    const label = brandOf(p);
    if (!label) continue;
    const key = brandKey(label);
    const entry = map.get(key);
    if (entry) entry.count++;
    else map.set(key, { key, label, count: 1 });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
