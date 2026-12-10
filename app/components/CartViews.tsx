"use client";

// Cart, checkout and order confirmation screens of the shop (home page).
import Link from "next/link";
import {
  ShoppingBag,
  X,
  Plus,
  Minus,
  Trash2,
  ChevronLeft,
  MapPin,
  Phone,
  User,
  MessageSquare,
  Clock,
  Check,
} from "lucide-react";
import {
  type CartItem,
  deliveryFeeFor,
  deliveryZones,
  isValidLebanesePhone,
  placeholderBgFor,
  cartItemKey,
  getVariantStock,
  getCartItemImage,
} from "./product";
import { WhatsAppIcon } from "./Footer";
import { useSite } from "./site/SiteProvider";
import { T } from "./site/T";

export type OrderForm = { name: string; phone: string; address: string; notes: string; area: string };

/** Delivery fee rules from the site settings. */
export function useDelivery() {
  const { content, price } = useSite();
  const { freeDeliveryThreshold } = content.settings;
  const zones = deliveryZones(content.settings);
  return {
    /** 0 = free, number = price, null = confirmed on WhatsApp, undefined = no area chosen yet */
    fee: (subtotal: number, area?: string) => deliveryFeeFor(subtotal, zones, area, freeDeliveryThreshold),
    zones,
    threshold: freeDeliveryThreshold,
    price,
  };
}

/** "Delivery" and "Total" lines of the cart, checkout and confirmation summaries. */
function DeliveryTotal({ subtotal, area, totalClass = "" }: { subtotal: number; area?: string; totalClass?: string }) {
  const { fee, price } = useDelivery();
  const f = fee(subtotal, area);
  return (
    <>
      <div className="flex justify-between gap-3 text-sm">
        <span className="text-muted-foreground"><T k="cart.delivery" /></span>
        {f === 0 ? (
          <span className="text-green-600 font-semibold"><T k="cart.free" /></span>
        ) : typeof f === "number" ? (
          <span className="font-medium">{price(f)}</span>
        ) : (
          <span className="text-muted-foreground text-right">{f === null ? <T k="cart.deliveryTbc" /> : <T k="cart.deliveryLater" />}</span>
        )}
      </div>
      <div className="flex justify-between font-bold border-t border-border pt-2 mt-2">
        <span><T k="cart.total" /></span>
        <span className={`text-primary ${totalClass}`}>
          {typeof f === "number" ? price(subtotal + f) : <T k="cart.plusDelivery" vars={{ amount: price(subtotal) }} />}
        </span>
      </div>
    </>
  );
}

function CartContent({
  cart,
  updateQuantity,
  removeFromCart,
  onCheckout,
  onContinue,
  totalPrice,
}: {
  cart: CartItem[];
  updateQuantity: (id: string, delta: number, variantName?: string) => void;
  removeFromCart: (id: string, variantName?: string) => void;
  onCheckout: () => void;
  onContinue: () => void;
  totalPrice: number;
}) {
  const { threshold, price } = useDelivery();
  if (cart.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
        <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
          <ShoppingBag size={28} className="text-muted-foreground/60" />
        </div>
        <h3
          className="text-xl font-bold text-foreground mb-2"
          style={{ fontFamily: "var(--font-display-family)" }}
        >
          <T k="cart.emptyTitle" />
        </h3>
        <p className="text-sm text-muted-foreground mb-6">
          <T k="cart.emptyText" />
        </p>
        <button
          onClick={onContinue}
          className="px-6 py-3 bg-primary text-primary-foreground g4l-cta font-semibold text-sm hover:bg-primary/90 transition-colors"
        >
          <T k="cart.emptyButton" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3" style={{ scrollbarWidth: "none" }}>
        {cart.map((item) => {
          const { product, quantity, variantName } = item;
          const stock = getVariantStock(product, variantName);
          return (
          <div key={cartItemKey(product.id, variantName)} className="flex gap-3 bg-secondary rounded-2xl p-3">
            <div className={`w-16 h-16 rounded-xl overflow-hidden shrink-0 ${placeholderBgFor(product.id)}`}>
              <img
                src={getCartItemImage(item)}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-muted-foreground">
                {product.category}
                {variantName ? ` · ${variantName}` : ""}
              </p>
              <p className="text-sm font-semibold text-foreground leading-tight truncate">
                {product.title}
              </p>
              <p className="text-sm font-bold text-primary mt-0.5">
                {price(product.price * quantity)}
              </p>
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-2 bg-card rounded-full px-1 py-1 shadow-sm">
                  <button
                    onClick={() => updateQuantity(product.id, -1, variantName)}
                    className="w-9 h-9 md:w-7 md:h-7 rounded-full bg-secondary flex items-center justify-center hover:bg-primary/10 transition-colors"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-5 text-center text-sm font-bold">{quantity}</span>
                  <button
                    onClick={() => updateQuantity(product.id, 1, variantName)}
                    disabled={quantity >= stock}
                    className="w-9 h-9 md:w-7 md:h-7 rounded-full bg-secondary flex items-center justify-center hover:bg-primary/10 transition-colors disabled:opacity-40 disabled:hover:bg-secondary"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <button
                  onClick={() => removeFromCart(product.id, variantName)}
                  className="text-muted-foreground hover:text-destructive transition-colors p-2.5 -m-1"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
          );
        })}
      </div>

      <div className="border-t border-border p-4 bg-card shrink-0">
        {threshold > 0 && totalPrice < threshold && (
          <p className="text-xs text-primary font-medium mb-3 bg-primary/10 rounded-lg px-3 py-2">
            <T k="cart.freeHint" vars={{ amount: price(threshold - totalPrice) }} />
          </p>
        )}
        <div className="space-y-1.5 mb-4">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground"><T k="cart.subtotal" /></span>
            <span className="font-medium">{price(totalPrice)}</span>
          </div>
          <DeliveryTotal subtotal={totalPrice} />
        </div>
        <button
          onClick={onCheckout}
          className="w-full py-4 bg-primary text-primary-foreground g4l-cta font-semibold text-base hover:bg-primary/90 active:scale-[0.98] transition-all"
        >
          <T k="cart.checkout" />
        </button>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          <T k="cart.cod" />
        </p>
      </div>
    </div>
  );
}

export function CartPage({
  cart,
  updateQuantity,
  removeFromCart,
  onCheckout,
  onBack,
  totalPrice,
}: {
  cart: CartItem[];
  updateQuantity: (id: string, delta: number, variantName?: string) => void;
  removeFromCart: (id: string, variantName?: string) => void;
  onCheckout: () => void;
  onBack: () => void;
  totalPrice: number;
}) {
  return (
    <div className="flex flex-col" style={{ height: "100dvh" }}>
      <div className="px-4 py-3.5 border-b border-border flex items-center gap-3 bg-card shrink-0">
        <button
          onClick={onBack}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft size={22} />
        </button>
        <h2
          className="text-lg font-bold text-foreground"
          style={{ fontFamily: "var(--font-display-family)" }}
        >
          <T k="cart.title" vars={{ n: cart.reduce((s, i) => s + i.quantity, 0) }} />
        </h2>
      </div>
      <div className="flex-1 overflow-hidden">
        <CartContent
          cart={cart}
          updateQuantity={updateQuantity}
          removeFromCart={removeFromCart}
          onCheckout={onCheckout}
          onContinue={onBack}
          totalPrice={totalPrice}
        />
      </div>
    </div>
  );
}

export function CartDrawer({
  open,
  onClose,
  cart,
  updateQuantity,
  removeFromCart,
  onCheckout,
  totalPrice,
}: {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  updateQuantity: (id: string, delta: number, variantName?: string) => void;
  removeFromCart: (id: string, variantName?: string) => void;
  onCheckout: () => void;
  totalPrice: number;
}) {
  return (
    <>
      {open && (
        <div
          className="hidden md:block fixed inset-0 bg-black/20 backdrop-blur-[1px] z-40"
          onClick={onClose}
        />
      )}
      <div
        className={`hidden md:flex flex-col fixed top-0 right-0 h-full w-96 bg-card shadow-2xl z-50 transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <h2
            className="text-lg font-bold text-foreground"
            style={{ fontFamily: "var(--font-display-family)" }}
          >
            <T k="cart.drawerTitle" vars={{ n: cart.reduce((s, i) => s + i.quantity, 0) }} />
          </h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors p-1"
          >
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-hidden">
          <CartContent
            cart={cart}
            updateQuantity={updateQuantity}
            removeFromCart={removeFromCart}
            onCheckout={onCheckout}
            onContinue={onClose}
            totalPrice={totalPrice}
          />
        </div>
      </div>
    </>
  );
}

export function CheckoutPage({
  cart,
  totalPrice,
  orderForm,
  setOrderForm,
  onPlaceOrder,
  onBack,
}: {
  cart: CartItem[];
  totalPrice: number;
  orderForm: OrderForm;
  setOrderForm: React.Dispatch<React.SetStateAction<OrderForm>>;
  onPlaceOrder: () => void;
  onBack: () => void;
}) {
  const { t } = useSite();
  const { fee, zones, price } = useDelivery();
  const phoneValid = isValidLebanesePhone(orderForm.phone);
  const isValid = orderForm.name.trim() && phoneValid && orderForm.area && orderForm.address.trim();
  const areaFeeTbc = !!orderForm.area && fee(totalPrice, orderForm.area) === null;

  const update = (field: string, value: string) =>
    setOrderForm((prev) => ({ ...prev, [field]: value }));

  return (
    <div className="pb-28 md:pb-10">
      <div className="px-4 md:px-6 lg:px-10 py-3">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft size={16} />
          <T k="checkout.back" />
        </button>
      </div>

      <div className="max-w-5xl mx-auto md:grid md:grid-cols-2 md:gap-8 md:px-6 lg:px-10 md:items-start">
        {/* Form */}
        <div className="px-4 md:px-0">
          <h2
            className="text-2xl font-bold text-foreground mb-1"
            style={{ fontFamily: "var(--font-display-family)" }}
          >
            <T k="checkout.title" />
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            <T k="checkout.subtitle" />
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-foreground mb-1.5">
                <T k="checkout.name" />
              </label>
              <div className="relative">
                <User
                  size={15}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  enterKeyHint="next"
                  placeholder={t("checkout.namePlaceholder")}
                  value={orderForm.name}
                  onChange={(e) => update("name", e.target.value)}
                  className="w-full pl-10 pr-4 py-3.5 bg-secondary rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/30 text-foreground placeholder:text-muted-foreground"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-1.5">
                <T k="checkout.phone" />
              </label>
              <div className="relative">
                <Phone
                  size={15}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  type="tel"
                  name="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  enterKeyHint="next"
                  placeholder={t("checkout.phonePlaceholder")}
                  value={orderForm.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  className="w-full pl-10 pr-4 py-3.5 bg-secondary rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/30 text-foreground placeholder:text-muted-foreground"
                />
              </div>
              {orderForm.phone.trim() !== "" && !phoneValid && (
                <p className="text-xs text-destructive mt-1.5">
                  <T k="checkout.phoneError" />
                </p>
              )}
            </div>

            <div>
              <label htmlFor="g4l-area" className="block text-sm font-semibold text-foreground mb-1.5">
                <T k="checkout.area" />
              </label>
              <div className="relative">
                <MapPin size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <select
                  id="g4l-area"
                  name="area"
                  value={orderForm.area}
                  onChange={(e) => update("area", e.target.value)}
                  className={`w-full pl-10 pr-10 py-3.5 bg-secondary rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/30 appearance-none ${
                    orderForm.area ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  <option value="" disabled>
                    {t("checkout.areaPlaceholder")}
                  </option>
                  {zones.map((z) => (
                    <option key={z.name} value={z.name}>
                      {z.name}
                      {typeof z.fee === "number" ? ` — ${z.fee === 0 ? t("cart.free") : price(z.fee)}` : ""}
                    </option>
                  ))}
                </select>
                <ChevronLeft size={16} className="absolute right-4 top-1/2 -translate-y-1/2 -rotate-90 text-muted-foreground pointer-events-none" />
              </div>
              {areaFeeTbc && (
                <p className="text-xs text-muted-foreground mt-1.5">
                  <T k="checkout.areaTbc" />
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-1.5">
                <T k="checkout.address" />
              </label>
              <div className="relative">
                <MapPin
                  size={15}
                  className="absolute left-4 top-4 text-muted-foreground"
                />
                <textarea
                  name="street-address"
                  autoComplete="street-address"
                  placeholder={t("checkout.addressPlaceholder")}
                  value={orderForm.address}
                  onChange={(e) => update("address", e.target.value)}
                  rows={3}
                  className="w-full pl-10 pr-4 py-3 bg-secondary rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/30 text-foreground placeholder:text-muted-foreground resize-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-1.5">
                <T k="checkout.notes" />{" "}
                <span className="font-normal text-muted-foreground"><T k="checkout.optional" /></span>
              </label>
              <div className="relative">
                <MessageSquare
                  size={15}
                  className="absolute left-4 top-3.5 text-muted-foreground"
                />
                <textarea
                  placeholder={t("checkout.notesPlaceholder")}
                  value={orderForm.notes}
                  onChange={(e) => update("notes", e.target.value)}
                  rows={2}
                  className="w-full pl-10 pr-4 py-3 bg-secondary rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/30 text-foreground placeholder:text-muted-foreground resize-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <div className="flex items-center gap-3 p-3.5 bg-amber-50 rounded-xl border border-amber-200">
              <Clock size={16} className="text-amber-600 shrink-0" />
              <p className="text-sm text-amber-800">
                <T k="checkout.etaLabel" />{" "}
                <strong><T k="checkout.etaValue" /></strong>
              </p>
            </div>
            <div className="flex items-center gap-3 p-3.5 bg-green-50 rounded-xl border border-green-200">
              <Check size={16} className="text-green-600 shrink-0" />
              <p className="text-sm text-green-800">
                <strong><T k="checkout.codTitle" /></strong> <T k="checkout.codText" />
              </p>
            </div>
          </div>

          {/* Mobile CTA */}
          <div className="md:hidden mt-6">
            <button
              onClick={onPlaceOrder}
              disabled={!isValid}
              className={`w-full py-4 g4l-cta font-semibold text-base flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                isValid
                  ? "bg-[#25D366] text-white hover:bg-[#20bc5a]"
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              }`}
            >
              <WhatsAppIcon />
              <T k="checkout.place" />
            </button>
            {!isValid && (
              <p className="text-center text-xs text-muted-foreground mt-2">
                <T k="checkout.fillRequired" />
              </p>
            )}
          </div>
        </div>

        {/* Order Summary */}
        <div className="md:sticky md:top-20 px-4 md:px-0 mt-6 md:mt-0">
          <div className="bg-card rounded-2xl border border-border overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="font-semibold text-foreground"><T k="checkout.summary" /></h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                <T k="checkout.items" vars={{ n: cart.reduce((s, i) => s + i.quantity, 0) }} />
              </p>
            </div>
            <div
              className="px-5 py-4 space-y-3 max-h-64 overflow-y-auto"
              style={{ scrollbarWidth: "none" }}
            >
              {cart.map((item) => {
                const { product, quantity, variantName } = item;
                return (
                <div key={cartItemKey(product.id, variantName)} className="flex gap-3 items-center">
                  <div className={`w-12 h-12 rounded-lg overflow-hidden shrink-0 ${placeholderBgFor(product.id)}`}>
                    <img
                      src={getCartItemImage(item)}
                      alt={product.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {product.title}
                      {variantName ? ` (${variantName})` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground"><T k="checkout.qty" vars={{ n: quantity }} /></p>
                  </div>
                  <p className="text-sm font-bold text-primary shrink-0">
                    {price(product.price * quantity)}
                  </p>
                </div>
                );
              })}
            </div>
            <div className="px-5 py-4 border-t border-border space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground"><T k="cart.subtotal" /></span>
                <span className="font-medium">{price(totalPrice)}</span>
              </div>
              <DeliveryTotal subtotal={totalPrice} area={orderForm.area} totalClass="text-lg" />
            </div>
          </div>

          {/* Desktop CTA */}
          <button
            onClick={onPlaceOrder}
            disabled={!isValid}
            className={`hidden md:flex w-full mt-4 py-4 g4l-cta font-semibold text-base items-center justify-center gap-2 transition-all active:scale-[0.98] ${
              isValid
                ? "bg-[#25D366] text-white hover:bg-[#20bc5a]"
                : "bg-muted text-muted-foreground cursor-not-allowed"
            }`}
          >
            <WhatsAppIcon />
            <T k="checkout.place" />
          </button>
          {!isValid && (
            <p className="hidden md:block text-center text-xs text-muted-foreground mt-2">
              <T k="checkout.fillRequired" />
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function ConfirmationPage({
  orderForm,
  orderedItems,
  totalPrice,
  orderId,
  onContinueShopping,
}: {
  orderForm: OrderForm;
  orderedItems: CartItem[];
  totalPrice: number;
  orderId: string | null;
  onContinueShopping: () => void;
}) {
  const { t } = useSite();
  const { price } = useDelivery();
  const firstName = orderForm.name.split(" ")[0] || t("confirm.there");

  return (
    <div className="min-h-screen flex flex-col items-center pt-10 pb-16 px-4 md:px-6">
      <div className="w-full max-w-md">
        {/* Success circle */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-rose-100 to-pink-200 flex items-center justify-center">
              <Check size={40} className="text-primary" strokeWidth={2.5} />
            </div>
            <span className="absolute -top-1 -right-1 text-2xl">🎉</span>
          </div>
        </div>

        <div className="text-center mb-8">
          <h1
            className="text-3xl font-bold text-foreground mb-2"
            style={{ fontFamily: "var(--font-display-family)" }}
          >
            <T k="confirm.title" vars={{ name: firstName }} />
          </h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            <T k="confirm.text" />
          </p>
        </div>

        {/* WhatsApp banner */}
        <div className="bg-[#25D366]/10 border border-[#25D366]/25 rounded-2xl p-4 mb-5 flex items-center gap-3">
          <WhatsAppIcon className="w-9 h-9 fill-[#25D366] shrink-0" />
          <div>
            <p className="font-bold text-green-800 text-sm"><T k="confirm.waTitle" /></p>
            <p className="text-xs text-green-700 mt-0.5">
              <T k="confirm.waText" />
            </p>
          </div>
        </div>

        {/* Order summary card */}
        <div className="bg-card rounded-2xl border border-border overflow-hidden mb-6">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold text-foreground"><T k="checkout.summary" /></h3>
            <span className="text-xs text-muted-foreground bg-secondary px-2.5 py-1 rounded-full">
              <T k="checkout.items" vars={{ n: orderedItems.reduce((s, i) => s + i.quantity, 0) }} />
            </span>
          </div>
          <div className="px-5 py-4 space-y-3">
            {orderedItems.map((item) => {
              const { product, quantity, variantName } = item;
              return (
              <div key={cartItemKey(product.id, variantName)} className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg overflow-hidden shrink-0 ${placeholderBgFor(product.id)}`}>
                  <img
                    src={getCartItemImage(item)}
                    alt={product.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {product.title}
                    {variantName ? ` (${variantName})` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">x{quantity}</p>
                </div>
                <p className="text-sm font-bold text-primary shrink-0">
                  {price(product.price * quantity)}
                </p>
              </div>
              );
            })}
          </div>
          <div className="px-5 py-4 border-t border-border space-y-1.5">
            <DeliveryTotal subtotal={totalPrice} area={orderForm.area} />
            <div className="flex items-center gap-1.5 mt-2">
              <Clock size={13} className="text-muted-foreground" />
              <p className="text-xs text-muted-foreground">
                <T k="checkout.etaLabel" /> <strong><T k="checkout.etaValue" /></strong>
              </p>
            </div>
            <div className="flex items-start gap-1.5">
              <MapPin size={13} className="text-muted-foreground mt-0.5 shrink-0" />
              <p className="text-xs text-muted-foreground">{orderForm.area ? `${orderForm.area} — ${orderForm.address}` : orderForm.address}</p>
            </div>
          </div>
        </div>

        {orderId && (
          <Link
            href={`/order/${orderId}`}
            className="block w-full text-center py-3.5 mb-3 border-2 border-primary text-primary g4l-cta font-semibold text-sm hover:bg-primary/5 transition-colors"
          >
            <T k="confirm.track" />
          </Link>
        )}

        <button
          onClick={onContinueShopping}
          className="w-full py-4 bg-primary text-primary-foreground g4l-cta font-semibold text-base hover:bg-primary/90 active:scale-[0.98] transition-all"
        >
          <T k="confirm.continue" />
        </button>
      </div>
    </div>
  );
}
