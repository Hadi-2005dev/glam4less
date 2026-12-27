"use client";

import { useState } from "react";
import type { Node } from "@/lib/site/types";
import { brandsIn } from "@/lib/catalogFilters";
import { cssColor } from "@/lib/site/colors";
import { useAllProducts } from "./CatalogContext";
import { SmartLink } from "./SmartLink";
import { useSite } from "./SiteProvider";
import { T } from "./T";

/** "Shop by brand": the brands with the most products; a tap shows the products of that brand. */
export function BrandsBlock({ node }: { node: Node }) {
  const p = node.props as { limit?: number; showCount?: boolean };
  const { products } = useAllProducts();
  const { content } = useSite();
  const [all, setAll] = useState(false);
  const brands = brandsIn(products);
  const limit = Number(p.limit) || 8;
  const shown = all ? brands : brands.slice(0, limit);
  const pink = cssColor(content.header.pillBg);

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 md:gap-4">
        {shown.map((b) => (
          <SmartLink
            key={b.key}
            link={{ type: "url", value: `/?category=All&brand=${encodeURIComponent(b.key)}` }}
            className="g4l-brand flex flex-col items-center justify-center text-center gap-1 px-3 min-h-[84px] md:min-h-[112px]"
            style={{ background: pink }}
          >
            <span className="text-[15px] md:text-lg font-medium tracking-wide leading-tight">{b.label}</span>
            {p.showCount !== false && (
              <span className="text-xs opacity-60">
                {b.count} {b.count === 1 ? <T k="catalog.productOne" /> : <T k="catalog.productMany" />}
              </span>
            )}
          </SmartLink>
        ))}
      </div>
      {!all && brands.length > limit && (
        <div className="text-center mt-5">
          <button type="button" onClick={() => setAll(true)} className="min-h-11 px-3 text-sm font-semibold underline underline-offset-4 text-foreground">
            <T k="filter.allBrands" vars={{ n: brands.length }} />
          </button>
        </div>
      )}
    </>
  );
}
