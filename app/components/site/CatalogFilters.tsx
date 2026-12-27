"use client";

import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import {
  applyFilters,
  brandsIn,
  countFilters,
  FLAGS,
  hasFlag,
  inRange,
  NO_FILTERS,
  PRICE_RANGES,
  SORTS,
  type Filters,
} from "@/lib/catalogFilters";
import type { Product } from "../product";
import { CatalogContext } from "./CatalogContext";
import { useSite } from "./SiteProvider";
import { T } from "./T";

const BRANDS_SHOWN = 10;

const toggle = <V,>(list: V[], value: V) => (list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

function useLabels() {
  const { t, content } = useSite();
  const cur = content.settings.currency || "$";
  return {
    price: (key: string) => {
      const r = PRICE_RANGES.find((x) => x.key === key)!;
      if (r.min === 0) return t("filter.priceUnder", { price: `${cur}${r.max}` });
      if (r.max === Infinity) return t("filter.priceOver", { price: `${cur}${r.min}` });
      return `${cur}${r.min} – ${cur}${r.max}`;
    },
  };
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-10 px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
        active ? "bg-primary text-primary-foreground border-primary" : "bg-background text-foreground border-foreground/20 hover:border-foreground/50"
      }`}
    >
      {children}
    </button>
  );
}

function Group({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="py-4 border-b border-foreground/10 last:border-b-0">
      <h3 className="text-sm font-semibold text-foreground mb-3">{title}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

/** The filter panel: from the bottom on phones, from the right on computers. */
export function FilterPanel({
  products,
  categories,
  category,
  filters,
  onApply,
  onClose,
}: {
  /** Products matching the search, all categories */
  products: Product[];
  categories: string[];
  category: string;
  filters: Filters;
  onApply: (f: Filters, category: string) => void;
  onClose: () => void;
}) {
  const { t } = useSite();
  const label = useLabels();
  const [draft, setDraft] = useState(filters);
  const [cat, setCat] = useState(category);
  const [allBrands, setAllBrands] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Escape closes, and the page behind does not scroll
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const inCategory = (c: string) => (c === "All" ? products : products.filter((p) => p.category === c));
  // In the order chosen in the editor, then any other category the products use
  const used = new Set(products.map((p) => p.category).filter(Boolean));
  const usedCategories = [...categories.filter((c) => used.has(c)), ...[...used].filter((c) => !categories.includes(c))];
  const pool = inCategory(cat);
  const brands = brandsIn(pool);
  // the ones already picked always stay visible
  const shownBrands = allBrands ? brands : brands.filter((b, i) => i < BRANDS_SHOWN || draft.brands.includes(b.key));
  const count = applyFilters(pool, draft).length;

  const pickCategory = (c: string) => {
    const available = new Set(brandsIn(inCategory(c)).map((b) => b.key));
    setCat(c);
    setDraft((d) => ({ ...d, brands: d.brands.filter((b) => available.has(b)) }));
  };
  // Nothing to choose when every product (or none) has it
  const flags = FLAGS.filter((f) => {
    const n = products.filter((p) => hasFlag(p, f)).length;
    return draft.flags.includes(f) || (n > 0 && n < products.length);
  });

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={t("filter.title")}>
      <div className="absolute inset-0 bg-black/40 g4l-fade-in" onClick={onClose} />
      <div className="g4l-filter-panel absolute bg-background shadow-2xl flex flex-col inset-x-0 bottom-0 max-h-[85dvh] rounded-t-2xl md:inset-y-0 md:left-auto md:right-0 md:w-[400px] md:max-h-none md:rounded-none">
        <div className="flex items-center justify-between px-5 py-4 border-b border-foreground/10 shrink-0">
          <h2 className="text-lg font-semibold text-foreground">
            <T k="filter.title" />
          </h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t("filter.close")} className="p-2 -mr-2 text-muted-foreground hover:text-foreground">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5">
          <Group title={<T k="filter.sort" />}>
            <Chip active={!draft.sort} onClick={() => setDraft({ ...draft, sort: null })}>
              <T k="filter.sortDefault" />
            </Chip>
            {SORTS.map((s) => (
              <Chip key={s} active={draft.sort === s} onClick={() => setDraft({ ...draft, sort: s })}>
                <T k={`filter.${s}`} />
              </Chip>
            ))}
          </Group>
          <Group title={<T k="filter.category" />}>
            {["All", ...usedCategories].map((c) => (
              <Chip key={c} active={cat === c} onClick={() => pickCategory(c)}>
                {c === "All" ? <T k="catalog.allCategories" /> : c}
              </Chip>
            ))}
          </Group>
          <Group title={<T k="filter.price" />}>
            {PRICE_RANGES.filter((r) => draft.prices.includes(r.key) || products.some((p) => inRange(p, r.key))).map((r) => (
              <Chip key={r.key} active={draft.prices.includes(r.key)} onClick={() => setDraft({ ...draft, prices: toggle(draft.prices, r.key) })}>
                {label.price(r.key)}
              </Chip>
            ))}
          </Group>
          {flags.length > 0 && (
            <Group title={<T k="filter.only" />}>
              {flags.map((f) => (
                <Chip key={f} active={draft.flags.includes(f)} onClick={() => setDraft({ ...draft, flags: toggle(draft.flags, f) })}>
                  <T k={`filter.${f}`} />
                </Chip>
              ))}
            </Group>
          )}
          {brands.length > 0 && (
            <Group title={<T k="filter.brand" />}>
              {shownBrands.map((b) => (
                <Chip key={b.key} active={draft.brands.includes(b.key)} onClick={() => setDraft({ ...draft, brands: toggle(draft.brands, b.key) })}>
                  {b.label} <span className="opacity-60">({b.count})</span>
                </Chip>
              ))}
              {shownBrands.length < brands.length && (
                <button type="button" onClick={() => setAllBrands(true)} className="min-h-10 px-2 text-sm font-semibold underline underline-offset-4 text-foreground">
                  <T k="filter.allBrands" vars={{ n: brands.length }} />
                </button>
              )}
            </Group>
          )}
        </div>

        <div className="flex gap-3 px-5 pt-3 border-t border-foreground/10 shrink-0" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 14px)" }}>
          <button
            type="button"
            onClick={() => {
              setDraft(NO_FILTERS);
              setCat("All");
            }}
            className="h-12 px-4 text-sm font-semibold text-foreground underline underline-offset-4"
          >
            <T k="filter.clear" />
          </button>
          <button
            type="button"
            disabled={count === 0}
            onClick={() => onApply(draft, cat)}
            className="flex-1 h-12 g4l-cta bg-primary text-primary-foreground text-sm font-semibold active:scale-[0.98] transition disabled:opacity-40"
          >
            {count === 0 ? <T k="catalog.emptyTitle" /> : <T k={count === 1 ? "filter.showOne" : "filter.show"} vars={{ n: count }} />}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Above the products: the "Filters" button, and one removable chip per filter in use. */
export function FilterBar({ countText }: { countText?: ReactNode }) {
  const catalog = useContext(CatalogContext);
  const label = useLabels();
  const { t, content } = useSite();
  const barRef = useRef<HTMLDivElement>(null);
  const [passed, setPassed] = useState(false);

  // Phones: once this bar has scrolled away, a small round button keeps the filters one tap away
  useEffect(() => {
    const el = barRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // the area is extended far below the screen: only "scrolled past the top" counts as gone,
    // even after a jump straight down the page
    const io = new IntersectionObserver(([e]) => setPassed(!e.isIntersecting), { rootMargin: "0px 0px 1000000px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!catalog) return null;
  const { filters: f, setFilters, openFilters, products } = catalog;
  const n = countFilters(f);
  const brandLabels = new Map(brandsIn(products).map((b) => [b.key, b.label]));
  const chips: { key: string; text: ReactNode; without: Filters }[] = [
    ...(f.sort ? [{ key: "sort", text: <T k={`filter.${f.sort}`} />, without: { ...f, sort: null } }] : []),
    ...f.prices.map((k) => ({ key: `p${k}`, text: label.price(k), without: { ...f, prices: toggle(f.prices, k) } })),
    ...f.flags.map((k) => ({ key: k, text: <T k={`filter.${k}`} />, without: { ...f, flags: toggle(f.flags, k) } })),
    ...f.brands.map((k) => ({ key: `b${k}`, text: brandLabels.get(k) ?? k, without: { ...f, brands: toggle(f.brands, k) } })),
  ];

  return (
    <div ref={barRef} className="mb-4">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={openFilters}
          className="shrink-0 inline-flex items-center gap-2 h-11 px-5 rounded-full border border-foreground/80 text-sm font-semibold text-foreground bg-background hover:bg-secondary transition-colors"
        >
          <SlidersHorizontal size={16} />
          <T k="filter.button" />
          {n > 0 && (
            <span className="min-w-5 h-5 px-1 rounded-full bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center justify-center">{n}</span>
          )}
        </button>
        {countText && <p className="g4l-count text-xs text-muted-foreground text-right">{countText}</p>}
      </div>
      {n > 0 && (
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setFilters(c.without)}
              className="inline-flex items-center gap-1.5 min-h-9 pl-3 pr-2 rounded-full bg-foreground/[0.07] text-xs font-medium text-foreground"
            >
              {c.text} <X size={13} />
            </button>
          ))}
          <button type="button" onClick={() => setFilters(NO_FILTERS)} className="min-h-9 px-2 text-xs font-semibold underline underline-offset-4 text-foreground">
            <T k="filter.clear" />
          </button>
        </div>
      )}
      {passed && (
        <button
          type="button"
          onClick={openFilters}
          aria-label={t("filter.button")}
          className="md:hidden fixed left-3 z-30 w-12 h-12 rounded-full bg-background border border-foreground/20 shadow-lg flex items-center justify-center text-foreground g4l-fade-in"
          style={{ bottom: `calc(env(safe-area-inset-bottom, 0px) + ${content.header.mobileBar === false ? 20 : 70}px)` }}
        >
          <SlidersHorizontal size={18} />
          {n > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-primary text-primary-foreground text-[11px] font-bold flex items-center justify-center">{n}</span>
          )}
        </button>
      )}
    </div>
  );
}
