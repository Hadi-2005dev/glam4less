"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { cssColor } from "@/lib/site/colors";
import { productTitleStyle } from "@/lib/site/cards";
import { BADGE_COLORS, getBadgeKey, placeholderBgFor, StarRating, type Product } from "../product";
import { FavoriteButton } from "./FavoriteButton";
import { useSite } from "./SiteProvider";
import { T } from "./T";

// Next.js doesn't restore catalog scroll position when returning from a
// product page (different top-level route = fresh mount), so we save/restore
// it ourselves via sessionStorage around the round trip.
export const CATALOG_SCROLL_KEY = "g4l_catalog_scroll";
export function saveScrollPosition() {
  // only the home page restores it: a product opened from another page must not change it
  if (typeof window !== "undefined" && window.location.pathname === "/") {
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
  const hasVariants = !!product.variants && product.variants.length > 0;
  const zoom = card.hover === "zoom" || card.hover === "lift-zoom";
  const lift = card.hover === "lift" || card.hover === "lift-zoom";
  const boutique = card.layout === "boutique";
  const center = card.align === "center";
  const imageBg = cssColor(card.imageBg);

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onAddToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  const buttonStyle = { background: cssColor(card.buttonBg), color: cssColor(card.buttonColor) };
  const titleVars = {
    ...productTitleStyle(card),
    color: cssColor(card.titleColor),
    "--ct-fs": `${card.titleSize || (boutique ? 15 : 12)}px`,
  } as CSSProperties;
  const priceVars = { color: cssColor(card.priceColor), "--cp-fs": `${card.priceSize || (boutique ? 17 : 14)}px` } as CSSProperties;

  const badges = (
    <>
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
    </>
  );

  const photo = (
    <Link href={`/product/${product.id}`} className="absolute inset-0 block" onClick={saveScrollPosition}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        // Loaded only when the card comes near the screen: the home page shows every product.
        // "loading" stays before "src", otherwise some browsers start the download first.
        loading="lazy"
        decoding="async"
        src={product.image_url}
        alt={product.title}
        className={`w-full h-full transition-transform duration-300 ${zoom ? "group-hover:scale-105" : ""}`}
        style={{ objectFit: card.imageFit || "cover" }}
      />
    </Link>
  );

  const details = (
    <>
      {card.showCategory && <p className="text-[10px] text-muted-foreground mb-0.5">{product.category}</p>}
      <h3 className="g4l-card-title leading-snug line-clamp-2" style={titleVars}>
        {product.title}
      </h3>
      {card.showRating && (
        <div className={`flex items-center gap-1 mt-1 ${center ? "justify-center" : ""}`}>
          <StarRating rating={product.rating} />
          <span className="text-[9px] text-muted-foreground">({product.reviews_count})</span>
        </div>
      )}
      <div className={`flex items-baseline gap-1.5 mt-1.5 ${center ? "justify-center" : ""}`}>
        <span className={`g4l-card-price ${boutique ? "font-medium" : "font-bold"}`} style={priceVars}>
          {price(product.price)}
        </span>
        {product.original_price && (
          <span className="text-[11px] text-muted-foreground line-through">{price(product.original_price)}</span>
        )}
      </div>
    </>
  );

  if (boutique) {
    const btnClass =
      "g4l-card-btn inline-flex items-center justify-center gap-1.5 max-w-full whitespace-nowrap uppercase transition-opacity hover:opacity-85 active:scale-[0.98]";
    const btnStyle = { ...buttonStyle, borderRadius: card.buttonRadius >= 999 ? 9999 : card.buttonRadius };
    return (
      <div
        className={`group flex flex-col h-full transition-all duration-200 ${card.border ? "border border-border" : ""} ${
          card.shadow !== "none" ? CARD_SHADOWS[card.shadow] ?? "" : ""
        } ${lift ? "hover:-translate-y-1" : ""} ${center ? "text-center" : ""}`}
        style={{ background: cssColor(card.bg), borderRadius: card.radius, padding: card.border || card.shadow !== "none" ? 10 : 0 }}
      >
        <div
          className={`relative overflow-hidden ${imageBg ? "" : placeholderBgFor(product.id)}`}
          style={{ aspectRatio: (card.imageRatio || "1/1").replace(":", "/"), background: imageBg, borderRadius: Math.max(0, card.radius - 4) }}
        >
          {photo}
          {badges}
          <FavoriteButton id={product.id} className="absolute top-1 right-1 z-10 w-9 h-9 bg-background/80" />
        </div>
        <Link href={`/product/${product.id}`} className="block pt-3 px-1 flex-1" onClick={saveScrollPosition}>
          {details}
        </Link>
        {card.showAddButton && (
          <div className={`pt-3 px-1 ${center ? "flex justify-center" : ""}`}>
            {hasVariants ? (
              <Link href={`/product/${product.id}`} className={btnClass} style={btnStyle} onClick={saveScrollPosition}>
                <T k="card.chooseShade" />
              </Link>
            ) : (
              <button
                onClick={handleAdd}
                disabled={product.stock === 0}
                className={`${btnClass} disabled:opacity-40 disabled:cursor-not-allowed`}
                style={btnStyle}
              >
                {added ? <T k="card.added" /> : <T k="card.addToCart" />}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden ${card.border === false ? "" : "border border-border"} group transition-all duration-200 ${CARD_SHADOWS[card.shadow] ?? CARD_SHADOWS.sm} ${lift ? "hover:-translate-y-1" : ""} ${center ? "text-center" : ""}`}
      style={{ background: cssColor(card.bg), borderRadius: card.radius }}
    >
      <div
        className={`relative ${imageBg ? "" : placeholderBgFor(product.id)} overflow-hidden`}
        style={{ aspectRatio: (card.imageRatio || "1/1").replace(":", "/"), background: imageBg }}
      >
        {photo}
        {badges}
        <FavoriteButton id={product.id} className="absolute top-1 right-1 z-10 w-9 h-9 bg-background/80" />
        {card.showAddButton &&
          (hasVariants ? (
            <Link
              href={`/product/${product.id}`}
              className="absolute bottom-2 right-2 w-9 h-9 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shadow-md hover:opacity-90 transition-all duration-200"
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
              className={`absolute bottom-2 right-2 w-9 h-9 sm:w-7 sm:h-7 rounded-full flex items-center justify-center shadow-md transition-all duration-200 ${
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
        {details}
      </Link>
    </div>
  );
}
