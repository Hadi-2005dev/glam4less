"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Filters } from "@/lib/catalogFilters";
import type { Product } from "../product";

export type CatalogValue = {
  products: Product[];
  filtered: Product[];
  category: string;
  loading: boolean;
  filters: Filters;
  setFilters: (f: Filters) => void;
  openFilters: () => void;
};

/** Provided by the home page (which owns the category / search filters). */
export const CatalogContext = createContext<CatalogValue | null>(null);

let cache: Promise<Product[]> | null = null;

// The products last loaded by the home page: coming back to it, or opening a product, shows
// them at once (the home page still refreshes them right after).
let last: Product[] | null = null;
export const lastProducts = () => last;
export const rememberProducts = (list: Product[]) => {
  last = list;
};

/** All products: from the home page catalog when available, otherwise fetched once. */
export function useAllProducts(): { products: Product[]; loading: boolean } {
  const catalog = useContext(CatalogContext);
  const [state, setState] = useState<{ products: Product[]; loading: boolean }>(() =>
    last ? { products: last, loading: false } : { products: [], loading: !catalog },
  );

  useEffect(() => {
    if (catalog || last) return;
    let cancelled = false;
    if (!cache) {
      cache = Promise.resolve(createClient().from("products").select("*")).then(({ data, error }) => {
        if (error) {
          cache = null;
          return [];
        }
        return (data ?? []) as Product[];
      });
    }
    cache.then((products) => {
      if (!cancelled) setState({ products, loading: false });
    });
    return () => {
      cancelled = true;
    };
  }, [catalog]);

  if (catalog) return { products: catalog.products, loading: catalog.loading };
  return state;
}
