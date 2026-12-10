"use client";

import { useMemo, useState } from "react";
import { Copy, Search, Trash2, X, ChevronRight } from "lucide-react";
import { Chip, Stepper } from "./ui";
import { LOW_STOCK, money, stockOf, type Product } from "./shared";

type Filter = "all" | "out" | "low" | "nophoto";

export function ProductList({
  products,
  categories,
  onEdit,
  onDuplicate,
  onDelete,
  onStock,
}: {
  products: Product[];
  categories: string[];
  onEdit: (p: Product) => void;
  onDuplicate: (p: Product) => void;
  onDelete: (p: Product) => void;
  onStock: (p: Product, stock: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(
    () => ({
      out: products.filter((p) => stockOf(p) === 0).length,
      low: products.filter((p) => stockOf(p) > 0 && stockOf(p) <= LOW_STOCK).length,
      nophoto: products.filter((p) => p.variants?.some((v) => !v.image_url)).length,
    }),
    [products]
  );
  const usedCategories = useMemo(() => {
    const present = new Set(products.map((p) => p.category));
    return [...categories.filter((c) => present.has(c)), ...[...present].filter((c) => !categories.includes(c))];
  }, [products, categories]);

  const q = query.trim().toLowerCase();
  const list = products.filter((p) => {
    if (category !== "All" && p.category !== category) return false;
    if (q && !p.title.toLowerCase().includes(q) && !(p.variants ?? []).some((v) => v.name.toLowerCase().includes(q))) return false;
    const s = stockOf(p);
    if (filter === "out") return s === 0;
    if (filter === "low") return s > 0 && s <= LOW_STOCK;
    if (filter === "nophoto") return !!p.variants?.some((v) => !v.image_url);
    return true;
  });

  return (
    <div>
      {/* search + filters */}
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] md:top-16 z-20 bg-background/95 backdrop-blur-md -mx-4 px-4 pt-3 pb-2 space-y-2 border-b border-border/60">
        <div className="relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${products.length} products or shades`}
            className="w-full h-11 pl-10 pr-10 rounded-full bg-card border border-border text-base outline-none focus:border-foreground/40"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-muted-foreground" aria-label="Clear">
              <X size={17} />
            </button>
          )}
        </div>
        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 no-scrollbar">
          <Chip active={category === "All" && filter === "all"} onClick={() => { setCategory("All"); setFilter("all"); }}>
            All
          </Chip>
          {counts.out > 0 && (
            <Chip tone="warn" active={filter === "out"} onClick={() => setFilter(filter === "out" ? "all" : "out")}>
              Sold out · {counts.out}
            </Chip>
          )}
          {counts.low > 0 && (
            <Chip tone="warn" active={filter === "low"} onClick={() => setFilter(filter === "low" ? "all" : "low")}>
              Low stock · {counts.low}
            </Chip>
          )}
          {counts.nophoto > 0 && (
            <Chip tone="warn" active={filter === "nophoto"} onClick={() => setFilter(filter === "nophoto" ? "all" : "nophoto")}>
              Shade photos missing · {counts.nophoto}
            </Chip>
          )}
          {usedCategories.map((c) => (
            <Chip key={c} active={category === c} onClick={() => setCategory(category === c ? "All" : c)}>
              {c}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid gap-3 pt-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((p) => (
          <ProductRow key={p.id} p={p} onEdit={onEdit} onDuplicate={onDuplicate} onDelete={onDelete} onStock={onStock} />
        ))}
      </div>
      {list.length === 0 && (
        <p className="text-center text-muted-foreground py-16">{products.length ? "No product matches." : "No products yet. Tap + to add one."}</p>
      )}
    </div>
  );
}

function ProductRow({
  p,
  onEdit,
  onDuplicate,
  onDelete,
  onStock,
}: {
  p: Product;
  onEdit: (p: Product) => void;
  onDuplicate: (p: Product) => void;
  onDelete: (p: Product) => void;
  onStock: (p: Product, stock: number) => void;
}) {
  const s = stockOf(p);
  const shades = p.variants ?? [];
  const noPhoto = shades.filter((v) => !v.image_url).length;
  return (
    <div className="rounded-2xl bg-card border border-border p-3 flex gap-3">
      <button type="button" onClick={() => onEdit(p)} className="w-20 h-20 rounded-xl bg-white border border-border overflow-hidden shrink-0" aria-label={`Edit ${p.title}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.image_url} alt="" loading="lazy" className="w-full h-full object-contain" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
      </button>
      <div className="flex-1 min-w-0 flex flex-col">
        <button type="button" onClick={() => onEdit(p)} className="text-left flex items-start gap-1 group">
          <span className="flex-1 min-w-0">
            <span className="block font-semibold text-[15px] leading-snug text-foreground line-clamp-2">{p.title}</span>
            <span className="block text-[13px] text-muted-foreground mt-0.5">
              {p.category} · <span className="text-foreground font-semibold">{money(p.price)}</span>
              {p.original_price ? <span className="line-through ml-1">{money(p.original_price)}</span> : null}
            </span>
          </span>
          <ChevronRight size={18} className="text-muted-foreground shrink-0 mt-0.5" />
        </button>
        <div className="flex flex-wrap gap-1 mt-1.5">
          {s === 0 && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">Sold out</span>}
          {s > 0 && s <= LOW_STOCK && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Low stock</span>}
          {p.is_new && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">New</span>}
          {p.is_bestseller && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-pink-100 text-pink-700">Best seller</span>}
          {noPhoto > 0 && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">{noPhoto} shade photo{noPhoto > 1 ? "s" : ""} missing</span>}
        </div>
        <div className="flex items-center justify-between gap-2 mt-auto pt-2">
          {shades.length ? (
            <button type="button" onClick={() => onEdit(p)} className="text-[13px] text-muted-foreground text-left">
              <span className="font-semibold text-foreground">{s}</span> in stock · {shades.length} shades
            </button>
          ) : (
            <Stepper size="sm" value={s} onChange={(n) => onStock(p, n)} label={`Stock of ${p.title}`} />
          )}
          <div className="flex items-center">
            <button type="button" onClick={() => onDuplicate(p)} className="w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground active:bg-secondary" aria-label="Duplicate" title="Duplicate (copy into a new product)">
              <Copy size={17} />
            </button>
            <button type="button" onClick={() => onDelete(p)} className="w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground active:bg-secondary hover:text-destructive" aria-label="Delete" title="Delete">
              <Trash2 size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
