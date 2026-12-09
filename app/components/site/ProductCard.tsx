"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { cssColor } from "@/lib/site/colors";
import { BADGE_COLORS, getBadgeKey, placeholderBgFor, StarRating, type Product } from "../product";
import { useSite } from "./SiteProvider";
import { T } from "./T";

// Next.js doesn't restore catalog scroll position when returning from a
// product page (different top-level route = fresh mount), so we save/restore
// it ourselves via sessionStorage around the round trip.
export const CATALOG_SCROLL_KEY = "g4l_catalog_scroll";
export function saveScrollPosition() {
  if (typeof window !== "undefined") {
    sessionStorage.setItem(CATALOG_SCROLL_KEY, String(window.scrollY));
  }
}

const CARD_SHADOWS: Record<string, string> = {
  none: "shadow-none hover:shadow-sm",
  sm: "shadow-sm hover:shadow-md",
  md: "shadow-md hover:shadow-lg",
  lg: "shadow-lg hover:shadow-xl",
};

export function ProductCard({ product, onAddToCart }: { product: Product; onAddToCart: (p: Product) => void }) {
  const { content, t, price } = useSite();
  const card = content.settings.productCard;
  const [added, setAdded] = useState(false);
  const badgeKey = getBadgeKey(product);
  const badgeLabel = badgeKey ? t(`badge.${badgeKey}`) : undefined;
  const placeholderBg = placeholderBgFor(product.id);
  const hasVariants = !!product.variants && product.variants.length > 0;
  const zoom = card.hover === "zoom" || card.hover === "lift-zoom";
  const lift = card.hover === "lift" || card.hover === "lift-zoom";

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onAddToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  const buttonStyle = { background: cssColor(card.buttonBg), color: cssColor(card.buttonColor) };

  return (
    <div
      className={`overflow-hidden border border-border group transition-all duration-200 ${CARD_SHADOWS[card.shadow] ?? CARD_SHADOWS.sm} ${lift ? "hover:-translate-y-1" : ""}`}
      style={{ background: cssColor(card.bg), borderRadius: card.radius }}
    >
      <div className={`relative ${placeholderBg} overflow-hidden`} style={{ aspectRatio: (card.imageRatio || "1/1").replace(":", "/") }}>
        <Link href={`/product/${product.id}`} className="absolute inset-0 block" onClick={saveScrollPosition}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image_url}
            alt={product.title}
            className={`w-full h-full transition-transform duration-300 ${zoom ? "group-hover:scale-105" : ""}`}
            style={{ objectFit: card.imageFit || "cover" }}
          />
        </Link>
        {card.showBadges && badgeKey && product.stock > 0 && (
          <span
            className={`absolute top-2 left-2 text-[9px] font-bold px-1.5 py-0.5 rounded-full tracking-wide ${
              BADGE_COLORS[badgeKey] ?? "bg-primary text-primary-foreground"
            }`}
          >
            {badgeLabel}
          </span>
        )}
        {product.stock === 0 && (
          <span className="absolute top-2 left-2 text-[9px] font-bold px-1.5 py-0.5 rounded-full tracking-wide bg-muted text-muted-foreground">
            <T k="product.outOfStock" />
          </span>
        )}
        {card.showAddButton &&
          (hasVariants ? (
            <Link
              href={`/product/${product.id}`}
              className="absolute bottom-2 right-2 w-7 h-7 rounded-full flex items-center justify-center shadow-md hover:opacity-90 transition-all duration-200"
              style={buttonStyle}
              title={t("product.chooseShade")}
              onClick={saveScrollPosition}
            >
              <Plus size={13} />
            </Link>
          ) : (
            <button
              onClick={handleAdd}
              disabled={product.stock === 0}
              className={`absolute bottom-2 right-2 w-7 h-7 rounded-full flex items-center justify-center shadow-md transition-all duration-200 ${
                product.stock === 0
                  ? "bg-muted text-muted-foreground cursor-not-allowed"
                  : added
                  ? "bg-green-500 text-white scale-110"
                  : "hover:opacity-90 active:scale-95"
              }`}
              style={product.stock === 0 || added ? undefined : buttonStyle}
            >
              {added ? <Check size={13} /> : <Plus size={13} />}
            </button>
          ))}
      </div>
      <Link href={`/product/${product.id}`} className="block p-2.5" onClick={saveScrollPosition}>
        {card.showCategory && <p className="text-[10px] text-muted-foreground mb-0.5">{product.category}</p>}
        <h3 className="text-xs font-semibold leading-tight line-clamp-2 mb-1.5" style={{ color: cssColor(card.titleColor) }}>
          {product.title}
        </h3>
        {card.showRating && (
          <div className="flex items-center gap-1 mb-2">
            <StarRating rating={product.rating} />
            <span className="text-[9px] text-muted-foreground">({product.reviews_count})</span>
          </div>
        )}
        <div className="flex items-baseline gap-1.5">
          <span className="text-sm font-bold" style={{ color: cssColor(card.priceColor) }}>
            {price(product.price)}
          </span>
          {product.original_price && (
            <span className="text-[10px] text-muted-foreground line-through">{price(product.original_price)}</span>
          )}
        </div>
      </Link>
    </div>
  );
}
