"use client";

import { useEffect, useRef, useState } from "react";
import { useSite } from "./site/SiteProvider";
import { FavoriteButton } from "./site/FavoriteButton";
import { ProductGallery } from "./site/ProductGallery";
import { ProductInfo } from "./site/ProductInfo";
import { T } from "./site/T";
import { productTitleStyle } from "@/lib/site/cards";
import {
  Star,
  ChevronLeft,
  Minus,
  Plus,
  ShoppingBag,
  Check,
  Clock,
  Share2,
} from "lucide-react";

export interface ProductVariant {
  name: string;
  image_url: string | null;
  stock: number;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  original_price: number | null;
  rating: number;
  reviews_count: number;
  category: string;
  image_url: string;
  stock: number;
  is_new: boolean;
  is_bestseller: boolean;
  variants?: ProductVariant[] | null;
  /** Brand for Google; empty = read from the product name */
  brand?: string | null;
  /** Other photos, after image_url */
  images?: string[] | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
  variantName?: string;
}

export const DELIVERY_FEE = 3;
export const FREE_DELIVERY_THRESHOLD = 25;

/** Delivery fee for a subtotal (fee and free-delivery threshold come from the site settings). */
export function getDeliveryFee(subtotal: number, fee = DELIVERY_FEE, threshold = FREE_DELIVERY_THRESHOLD) {
  return threshold > 0 && subtotal >= threshold ? 0 : fee;
}

export const BEIRUT = "Beirut";
export type DeliveryZone = { name: string; fee: number | null };

/** Delivery areas offered at checkout: Beirut (fixed price) first, then the other areas. */
export function deliveryZones(settings: { deliveryFee: number; deliveryZones?: DeliveryZone[] }): DeliveryZone[] {
  return [{ name: BEIRUT, fee: settings.deliveryFee }, ...(settings.deliveryZones ?? []).filter((z) => z.name.trim())];
}

/**
 * Delivery fee for an order: 0 when free (above the threshold, any area),
 * the area's price, null when the price is confirmed on WhatsApp, undefined
 * when no area has been chosen yet.
 */
export function deliveryFeeFor(subtotal: number, zones: DeliveryZone[], area: string | undefined, threshold: number): number | null | undefined {
  if (threshold > 0 && subtotal >= threshold) return 0;
  if (!area) return undefined;
  const zone = zones.find((z) => z.name === area);
  return zone ? zone.fee : null;
}

const VALID_LB_MOBILE_PREFIXES = ["03", "70", "71", "76", "78", "79", "81"];

export function isValidLebanesePhone(phone: string) {
  const digits = phone.replace(/[\s-]/g, "");
  if (!/^\d{8}$/.test(digits)) return false;
  return VALID_LB_MOBILE_PREFIXES.includes(digits.slice(0, 2));
}

export type BadgeKey = "bestSeller" | "new" | "sale";

export const BADGE_COLORS: Record<string, string> = {
  bestSeller: "bg-rose-500 text-white",
  new: "bg-violet-500 text-white",
  sale: "bg-amber-500 text-white",
  "Best Seller": "bg-rose-500 text-white",
  "New": "bg-violet-500 text-white",
  "Sale": "bg-amber-500 text-white",
  "Hot Deal": "bg-red-500 text-white",
};

const PLACEHOLDER_COLORS = [
  "bg-pink-100", "bg-rose-100", "bg-fuchsia-100", "bg-purple-100",
  "bg-pink-50", "bg-rose-50",
];

export function getBadgeKey(product: Product): BadgeKey | undefined {
  if (product.is_bestseller) return "bestSeller";
  if (product.is_new) return "new";
  if (product.original_price) return "sale";
  return undefined;
}

export function getBadge(product: Product): string | undefined {
  const key = getBadgeKey(product);
  return key === "bestSeller" ? "Best Seller" : key === "new" ? "New" : key === "sale" ? "Sale" : undefined;
}

function hashId(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function placeholderBgFor(id: string) {
  return PLACEHOLDER_COLORS[hashId(id) % PLACEHOLDER_COLORS.length];
}

export function cartItemKey(productId: string, variantName?: string) {
  return variantName ? `${productId}::${variantName}` : productId;
}

export function getVariantStock(product: Product, variantName?: string) {
  if (!variantName) return product.stock;
  const variant = product.variants?.find((v) => v.name === variantName);
  return variant ? variant.stock : product.stock;
}

export function getCartItemImage(item: CartItem) {
  const variant = item.product.variants?.find((v) => v.name === item.variantName);
  return variant?.image_url || item.product.image_url;
}

export function buildWhatsAppMessage(
  cart: CartItem[],
  orderForm: { name: string; phone: string; address: string; notes: string; area?: string },
  subtotal: number,
  trackingUrl?: string,
  delivery: { fee: number | null; currency?: string } = { fee: null }
) {
  const cur = delivery.currency || "$";
  const lines = cart.map(
    ({ product, quantity, variantName }) =>
      `• ${product.title}${variantName ? ` (${variantName})` : ""} x${quantity} — ${cur}${(
        product.price * quantity
      ).toFixed(2)}`
  );

  const deliveryFee = delivery.fee;

  return [
    `New order from ${orderForm.name}`,
    "",
    ...lines,
    "",
    `Subtotal: ${cur}${subtotal.toFixed(2)}`,
    `Delivery: ${deliveryFee === 0 ? "Free" : deliveryFee === null ? "To be confirmed" : `${cur}${deliveryFee.toFixed(2)}`}`,
    deliveryFee === null
      ? `Total: ${cur}${subtotal.toFixed(2)} + delivery`
      : `Total: ${cur}${(subtotal + deliveryFee).toFixed(2)}`,
    "",
    `Phone: ${orderForm.phone}`,
    orderForm.area ? `Area: ${orderForm.area}` : null,
    `Address: ${orderForm.address}`,
    orderForm.notes ? `Notes: ${orderForm.notes}` : null,
    trackingUrl ? "" : null,
    trackingUrl ? `Track your order: ${trackingUrl}` : null,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export function StarRating({ rating, size = 10 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          className={
            star <= Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "text-gray-200 fill-gray-200"
          }
        />
      ))}
    </div>
  );
}

export function ProductDetail({
  product,
  onBack,
  onAddToCart,
}: {
  product: Product;
  onBack: () => void;
  onAddToCart: (p: Product, qty: number, variantName?: string) => void;
}) {
  const variants = product.variants ?? [];
  const hasVariants = variants.length > 0;
  // Start on the first shade that can actually be bought.
  const [selectedVariant, setSelectedVariant] = useState<string | undefined>(
    (variants.find((v) => v.stock > 0) ?? variants[0])?.name
  );
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [shared, setShared] = useState(false);
  // Phones: once the big "Add to cart" button is off screen, a bar with the
  // same button sticks to the bottom so it is always one tap away.
  const ctaRef = useRef<HTMLButtonElement>(null);
  const [ctaVisible, setCtaVisible] = useState(true);
  const { t, price, content } = useSite();
  const badgeKey = getBadgeKey(product);

  const stock = getVariantStock(product, selectedVariant);
  const displayImage = variants.find((v) => v.name === selectedVariant)?.image_url || product.image_url;
  // The photo of the chosen shade first, then the other photos of the product
  const extra = product.images ?? [];
  const photos = [...new Set([displayImage, ...(extra.length ? [product.image_url, ...extra] : [])].filter(Boolean))];
  const shadePhotos = variants.some((v) => !!v.image_url);

  // Load every shade photo up front so switching shades shows the new photo at once.
  useEffect(() => {
    for (const v of product.variants ?? []) {
      if (v.image_url) {
        const img = new Image();
        img.src = v.image_url;
      }
    }
  }, [product]);

  useEffect(() => {
    const el = ctaRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setCtaVisible(entry.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const handleAdd = () => {
    onAddToCart(product, quantity, selectedVariant);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const text = t("product.shareText", { title: product.title, price: price(product.price) });

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: product.title, text, url });
      } catch {
        // user cancelled the native share sheet — nothing to do
      }
      return;
    }

    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`,
      "_blank"
    );
    setShared(true);
    setTimeout(() => setShared(false), 1500);
  };

  const discount = product.original_price
    ? Math.round((1 - product.price / product.original_price) * 100)
    : 0;

  return (
    <div className="pb-10">
      <div className="px-4 md:px-6 lg:px-10 py-3 flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 py-2 -my-2 pr-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft size={16} />
          <T k="product.back" />
        </button>
        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 py-2 -my-2 pl-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          {shared ? <Check size={16} className="text-green-500" /> : <Share2 size={16} />}
          {shared ? <T k="product.shared" /> : <T k="product.share" />}
        </button>
      </div>

      <div className="max-w-5xl mx-auto md:grid md:grid-cols-2 md:gap-8 md:px-6 lg:px-10 md:items-start">
        {/* Image */}
        <div className="md:sticky md:top-20 md:self-start">
          <div className="relative">
            <ProductGallery key={displayImage} photos={photos} alt={selectedVariant ? `${product.title} — ${selectedVariant}` : product.title} />
            <FavoriteButton id={product.id} size={22} className="absolute top-2 right-3 md:top-3 md:right-3 z-10 w-11 h-11 bg-background/85 shadow-sm" />
          </div>
        </div>

        {/* Details */}
        <div className="px-4 md:px-0 pt-5 md:pt-2">
          {badgeKey && content.settings.productCard.showBadges && (
            <span
              className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full mb-3 ${
                BADGE_COLORS[badgeKey] ?? "bg-primary text-primary-foreground"
              }`}
            >
              {t(`badge.${badgeKey}`)}
            </span>
          )}
          <p className="text-sm text-muted-foreground mb-1">{product.category}</p>
          <h1 className="text-2xl md:text-3xl text-foreground mb-3 leading-tight" style={productTitleStyle(content.settings.productCard)}>
            {product.title}
          </h1>

          {/* same switch as the product cards ("Afficher les étoiles" in the editor) */}
          {content.settings.productCard.showRating ? (
            <div className="flex items-center gap-2 mb-4">
              <StarRating rating={product.rating} size={14} />
              <span className="text-sm font-semibold text-foreground">{product.rating}</span>
              <span className="text-sm text-muted-foreground"><T k="product.reviews" vars={{ n: product.reviews_count }} /></span>
            </div>
          ) : (
            <div className="mb-1" />
          )}

          <div className="flex items-baseline gap-2 mb-5">
            <span className="text-3xl font-bold text-primary">{price(product.price)}</span>
            {product.original_price && (
              <>
                <span className="text-lg text-muted-foreground line-through">
                  {price(product.original_price)}
                </span>
                <span className="text-sm font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                  <T k="product.off" vars={{ n: discount }} />
                </span>
              </>
            )}
          </div>

          {hasVariants && (
            <div className="mb-5">
              <span className="text-sm font-semibold text-foreground">
                <T k="product.shade" />
                {selectedVariant ? `: ${selectedVariant}` : ""}
              </span>
              <div className="flex flex-wrap gap-2 mt-2">
                {variants.map((variant) => {
                  const active = selectedVariant === variant.name;
                  return (
                    <button
                      key={variant.name}
                      onClick={() => {
                        setSelectedVariant(variant.name);
                        setQuantity(1);
                      }}
                      disabled={variant.stock === 0}
                      aria-pressed={active}
                      className={`flex items-center gap-2 rounded-xl text-sm font-medium border transition-colors ${
                        shadePhotos ? "pl-1.5 pr-3 py-1.5" : "px-3 py-2"
                      } ${
                        variant.stock === 0
                          ? "opacity-40 cursor-not-allowed border-border text-muted-foreground"
                          : active
                          ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                          : "border-border text-foreground hover:border-primary/50"
                      }`}
                    >
                      {shadePhotos &&
                        (variant.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={variant.image_url} alt="" className="w-8 h-8 rounded-lg object-cover bg-white shrink-0" />
                        ) : (
                          <span className="w-8 h-8 rounded-lg bg-muted shrink-0" aria-hidden />
                        ))}
                      <span>
                        {variant.name}
                        {variant.stock === 0 ? <T k="product.variantOut" /> : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {stock > 0 && (
            <>
              {/* Quantity selector */}
              <div className="flex items-center gap-4 mb-2">
                <span className="text-sm font-semibold text-foreground"><T k="product.quantity" /></span>
                <div className="flex items-center gap-3 bg-secondary rounded-full px-1.5 py-1.5">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-10 h-10 md:w-8 md:h-8 rounded-full bg-card flex items-center justify-center shadow-sm hover:bg-primary/10 transition-colors active:scale-95"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-6 text-center font-bold text-foreground text-sm">{quantity}</span>
                  <button
                    onClick={() => setQuantity(Math.min(stock, quantity + 1))}
                    disabled={quantity >= stock}
                    className="w-10 h-10 md:w-8 md:h-8 rounded-full bg-card flex items-center justify-center shadow-sm hover:bg-primary/10 transition-colors active:scale-95 disabled:opacity-40 disabled:hover:bg-card"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            </>
          )}

          <button
            ref={ctaRef}
            onClick={handleAdd}
            disabled={stock === 0}
            className={`w-full py-4 g4l-cta text-base font-semibold transition-all duration-200 flex items-center justify-center gap-2 active:scale-[0.98] ${
              stock === 0
                ? "bg-muted text-muted-foreground cursor-not-allowed"
                : added
                ? "bg-green-500 text-white"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            }`}
          >
            {stock === 0 ? (
              <T k="product.outOfStock" />
            ) : added ? (
              <>
                <Check size={18} />
                <T k="product.added" />
              </>
            ) : (
              <>
                <ShoppingBag size={18} />
                <T k="product.addToCart" vars={{ price: price(product.price * quantity) }} />
              </>
            )}
          </button>

          <div className="mt-4 space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock size={14} className="text-primary/60" />
              <span><T k="product.eta" /></span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Check size={14} className="text-green-500" />
              <span><T k="product.cod" /></span>
            </div>
          </div>

          <ProductInfo product={product} />
        </div>
      </div>

      {stock > 0 && (
        <div
          className={`md:hidden fixed inset-x-0 bottom-0 z-30 bg-background/95 backdrop-blur border-t border-border px-4 pt-3 transition-transform duration-300 ${
            ctaVisible ? "translate-y-full" : "translate-y-0"
          }`}
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)" }}
          aria-hidden={ctaVisible}
        >
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={displayImage} alt="" className={`w-11 h-11 rounded-lg object-contain shrink-0 bg-white`} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{product.title}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {selectedVariant ? `${selectedVariant} · ` : ""}
                  {price(product.price)}
                </p>
              </div>
            </div>
            <button
              onClick={handleAdd}
              tabIndex={ctaVisible ? -1 : 0}
              className={`shrink-0 h-12 px-5 g4l-cta text-sm font-semibold flex items-center gap-2 active:scale-[0.97] transition-colors ${
                added ? "bg-green-500 text-white" : "bg-primary text-primary-foreground"
              }`}
            >
              {added ? <Check size={17} /> : <ShoppingBag size={17} />}
              {added ? <T k="product.added" /> : <T k="card.addToCart" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
