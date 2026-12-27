"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cssColor } from "@/lib/site/colors";
import { defaultContent } from "@/lib/site/defaults";
import { whatsappNumber } from "@/lib/site/links";
import type { Node } from "@/lib/site/types";
import { Footer } from "./components/Footer";
import { CategoryPills, MainHeader } from "./components/SiteHeader";
import { CartDrawer, CartPage, CheckoutPage, ConfirmationPage, type OrderForm } from "./components/CartViews";
import { CatalogContext } from "./components/site/CatalogContext";
import { CATALOG_SCROLL_KEY } from "./components/site/ProductCard";
import { NodesWithStyles } from "./components/site/RenderNodes";
import { HomeNavContext, type HomeNav } from "./components/site/SmartLink";
import { useSite } from "./components/site/SiteProvider";
import { T } from "./components/site/T";
import { rememberOrder } from "./components/MyOrders";
import { useCart } from "./context/CartContext";
import { type Product, type CartItem, buildWhatsAppMessage, deliveryFeeFor, deliveryZones } from "./components/product";

const supabase = createClient();

type Page = "catalog" | "cart" | "checkout" | "confirmation";

/** True when the node is (or contains) the main product catalog. */
function hasCatalog(node: Node): boolean {
  if (node.type === "products" && (node.props as { source?: string }).source === "catalog") return true;
  return (node.children ?? []).some(hasCatalog);
}

let fallbackCatalog: Node[] | null = null;
function getFallbackCatalog() {
  if (!fallbackCatalog) fallbackCatalog = defaultContent().pages.home.sections.filter(hasCatalog);
  return fallbackCatalog;
}

// The products of the last visit to this page: coming back from a product shows them at once
// (they are still refreshed right after).
let lastProducts: Product[] | null = null;
const rememberProducts = (list: Product[]) => {
  lastProducts = list;
};

function AppContent() {
  const { cart, totalItems, totalPrice, addToCart, removeFromCart, updateQuantity, clearCart } = useCart();
  const { content, price } = useSite();
  const home = content.pages.home;
  const settings = content.settings;
  const router = useRouter();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>(() => lastProducts ?? []);
  const [loading, setLoading] = useState(() => lastProducts === null);
  const [page, setPage] = useState<Page>("catalog");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);

  // Lets links like "/?category=Lips" or "/?search=gloss" (from the menu
  // drawer, a shared URL, or the browser back button) drive the catalog
  // filters. Also mirrors the reverse direction: selecting a category
  // updates the URL (see handleCategoryChange) so that navigating to a
  // product and back restores the same filter and scroll position.
  useEffect(() => {
    const cat = searchParams.get("category");
    const q = searchParams.get("search");
    setCategory(cat || "All");
    setSearch(q ?? "");
    setPage("catalog");
    // "/?cart=open" (cart icon of the other pages) opens the cart right away
    if (searchParams.get("cart") === "open") {
      if (window.innerWidth >= 768) setCartOpen(true);
      else setPage("cart");
    }
  }, [searchParams]);

  const handleCategoryChange = (cat: string) => {
    setCategory(cat);
    // Always keep an explicit ?category= param (even for "All") rather than
    // ever navigating to the bare "/" — Next.js's production Link/router
    // treats a same-pathname navigation to an empty query as a no-op when
    // the page is already at that pathname with a query string, silently
    // dropping the navigation (reproduced on the live site; not an issue
    // in `next dev`). Keeping the query non-empty sidesteps it entirely.
    const params = new URLSearchParams(searchParams.toString());
    params.set("category", cat);
    router.replace(`/?${params.toString()}`, { scroll: false });
  };

  // Header nav / logo / category tiles / banner links.
  const scrollToProducts = () => {
    setTimeout(() => {
      document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };
  const handleNavigate = (cat: string, scroll: "top" | "products") => {
    handleCategoryChange(cat);
    setPage("catalog");
    if (scroll === "products") scrollToProducts();
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const homeNav: HomeNav = {
    goProducts: () => handleNavigate("All", "products"),
    goCategory: (c) => handleNavigate(c, "top"),
    goHome: () => handleNavigate("All", "top"),
  };

  const [orderForm, setOrderForm] = useState<OrderForm>({
    name: "",
    phone: "",
    address: "",
    notes: "",
    area: "",
  });
  const [confirmedCart, setConfirmedCart] = useState<CartItem[]>([]);
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchProducts() {
      const { data, error } = await supabase.from("products").select("*");
      if (error) {
        console.error("Error fetching products:", error);
      } else {
        setProducts(data as Product[]);
        rememberProducts(data as Product[]);
      }
      setLoading(false);
    }
    fetchProducts();
  }, []);

  // Restore the scroll position saved (via saveScrollPosition) right before
  // navigating to a product, once the catalog is back and its content has
  // loaded. Runs once per mount of this route (see CATALOG_SCROLL_KEY).
  // Coming from another page with "#products" (e.g. "Shop All"), scroll to
  // the catalog once it exists.
  const restoredScrollRef = useRef(false);
  useEffect(() => {
    if (page !== "catalog" || loading || restoredScrollRef.current) return;
    restoredScrollRef.current = true;
    const saved = sessionStorage.getItem(CATALOG_SCROLL_KEY);
    if (saved) {
      sessionStorage.removeItem(CATALOG_SCROLL_KEY);
      requestAnimationFrame(() => window.scrollTo(0, Number(saved)));
    } else if (window.location.hash === "#products") {
      requestAnimationFrame(() => document.getElementById("products")?.scrollIntoView({ block: "start" }));
    }
  }, [page, loading]);

  const filteredProducts = products.filter((p) => {
    const matchesCategory = category === "All" || p.category === category;
    const matchesSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleCartClick = () => {
    if (window.innerWidth >= 768) {
      setCartOpen(true);
    } else {
      setPage("cart");
    }
  };

  const handleCheckout = () => {
    setCartOpen(false);
    setPage("checkout");
  };

  const handlePlaceOrder = () => {
    const waNumber = whatsappNumber(settings);
    // null = price confirmed on WhatsApp (areas outside Beirut without a set price)
    const fee = deliveryFeeFor(totalPrice, deliveryZones(settings), orderForm.area, settings.freeDeliveryThreshold) ?? null;
    const delivery = { fee, currency: settings.currency };
    // Generated up front (rather than read back after the insert) so it can
    // be included in the WhatsApp message, which must be opened synchronously
    // below — before any await — so mobile browsers don't block the popup.
    const orderId = crypto.randomUUID();
    const trackingUrl = `${window.location.origin}/order/${orderId}`;
    const message = buildWhatsAppMessage(cart, orderForm, totalPrice, trackingUrl, delivery);

    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`, "_blank");

    setConfirmedCart([...cart]);
    setConfirmedTotal(totalPrice);
    setConfirmedOrderId(orderId);
    clearCart();
    setCartOpen(false);
    setPage("confirmation");

    const orderTotal = Math.round((totalPrice + (fee ?? 0)) * 100) / 100;
    const itemCount = cart.reduce((n, item) => n + item.quantity, 0);
    supabase
      .from("orders")
      .insert({
        id: orderId,
        customer_name: orderForm.name,
        customer_phone: orderForm.phone,
        address: orderForm.area ? `${orderForm.area} — ${orderForm.address}` : orderForm.address,
        notes: orderForm.notes || null,
        items: cart.map(({ product, quantity, variantName }) => ({
          id: product.id,
          title: product.title,
          price: product.price,
          quantity,
          variant: variantName ?? null,
        })),
        total: orderTotal,
      })
      .then(({ error }) => {
        if (error) console.error("Failed to save order:", error);
        else rememberOrder({ id: orderId, at: new Date().toISOString(), total: orderTotal, items: itemCount });
      });
  };

  const isMobileCartPage = page === "cart";

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-sm text-muted-foreground">
          <T k="catalog.loading" />
        </p>
      </div>
    );
  }

  // Filtering (category / search) shows only the catalog; the rest of the
  // home page (banner, category tiles, anything added in the editor) shows
  // on the unfiltered home page.
  const showHome = category === "All" && search.trim() === "";
  const catalogSections = home.sections.filter(hasCatalog);
  const sections = showHome
    ? catalogSections.length
      ? home.sections
      : [...home.sections, ...getFallbackCatalog()]
    : catalogSections.length
    ? catalogSections
    : getFallbackCatalog();

  const renderPage = () => {
    switch (page) {
      case "catalog":
        return (
          <div className="pb-28 md:pb-10" style={home.background ? { background: cssColor(home.background) } : undefined}>
            <CategoryPills category={category} onPick={handleCategoryChange} />
            <NodesWithStyles nodes={sections} eagerFirst={showHome} />
          </div>
        );
      case "cart":
        return (
          <CartPage
            cart={cart}
            updateQuantity={updateQuantity}
            removeFromCart={removeFromCart}
            onCheckout={handleCheckout}
            onBack={() => setPage("catalog")}
            totalPrice={totalPrice}
          />
        );
      case "checkout":
        return (
          <CheckoutPage
            cart={cart}
            totalPrice={totalPrice}
            orderForm={orderForm}
            setOrderForm={setOrderForm}
            onPlaceOrder={handlePlaceOrder}
            onBack={() => setPage("cart")}
          />
        );
      case "confirmation":
        return (
          <ConfirmationPage
            orderForm={orderForm}
            orderedItems={confirmedCart}
            totalPrice={confirmedTotal}
            orderId={confirmedOrderId}
            onContinueShopping={() => setPage("catalog")}
          />
        );
      default:
        return null;
    }
  };

  return (
    <HomeNavContext.Provider value={homeNav}>
      <CatalogContext.Provider value={{ products, filtered: filteredProducts, category, loading }}>
        <div className="min-h-screen bg-background">
          {!isMobileCartPage && (
            <MainHeader
              search={search}
              setSearch={setSearch}
              category={category}
              showMobileSearch={page === "catalog"}
              onCartClick={handleCartClick}
            />
          )}

          <CartDrawer
            open={cartOpen}
            onClose={() => setCartOpen(false)}
            cart={cart}
            updateQuantity={updateQuantity}
            removeFromCart={removeFromCart}
            onCheckout={handleCheckout}
            totalPrice={totalPrice}
          />

          <main>{renderPage()}</main>

          {page === "catalog" && home.footer && <Footer />}

          {/* Mobile floating cart button */}
          {page === "catalog" && totalItems > 0 && (
            <div
              className="md:hidden fixed left-1/2 -translate-x-1/2 z-30"
              style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}
            >
              <button
                onClick={() => setPage("cart")}
                className="flex items-center gap-2.5 whitespace-nowrap bg-primary text-primary-foreground px-5 py-3.5 rounded-full shadow-xl font-semibold text-sm hover:bg-primary/90 active:scale-[0.97] transition-all"
                style={{ boxShadow: "0 8px 32px rgba(200,75,110,0.35)" }}
              >
                <ShoppingBag size={17} />
                <T k="cart.viewCart" />
                <span className="bg-white text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold leading-none">
                  {totalItems}
                </span>
                <span className="opacity-90 font-medium whitespace-nowrap">· {price(totalPrice)}</span>
              </button>
            </div>
          )}
        </div>
      </CatalogContext.Provider>
    </HomeNavContext.Provider>
  );
}

export default function App() {
  return (
    <Suspense fallback={null}>
      <AppContent />
    </Suspense>
  );
}
