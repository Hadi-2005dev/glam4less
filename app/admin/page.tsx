"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Eye, ShoppingCart, DollarSign, Palette, Plus, Package, ClipboardList, BarChart3, ImagePlus, PencilLine, X } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { useSite } from "../components/site/SiteProvider";
import { FALLBACK_CATEGORIES, money, supabase, type Order, type Product } from "./shared";
import { markStaffDevice } from "../components/VisitTracker";
import { ProductList } from "./ProductList";
import { ProductForm } from "./ProductForm";
import { QuickAdd } from "./QuickAdd";
import { OrderList } from "./OrderList";
import { Toast } from "./ui";

type Tab = "products" | "orders" | "analytics";
type Editor = { mode: "new" } | { mode: "edit"; product: Product } | { mode: "copy"; product: Product } | { mode: "quick" } | null;

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function startOfWeek(d: Date) {
  const x = startOfDay(d);
  const day = x.getDay();
  x.setDate(x.getDate() - (day === 0 ? 6 : day - 1)); // weeks start on Monday
  return x;
}
function startOfMonth(d: Date) {
  const x = startOfDay(d);
  x.setDate(1);
  return x;
}
const PERIODS = [
  { label: "Today", start: startOfDay },
  { label: "This week", start: startOfWeek },
  { label: "This month", start: startOfMonth },
];
// Since then a visit needs a real gesture on the page; before, some robots were counted.
const BETTER_COUNT_SINCE = new Date("2026-12-28T00:00:00+02:00");

function statsSince<T extends { created_at: string }>(items: T[], since: Date) {
  return items.filter((item) => new Date(item.created_at) >= since);
}

const LAST_CATEGORY_KEY = "g4l_admin_last_category";

export default function AdminPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>("products");
  // Categories are managed in the visual editor (Réglages > Catégories).
  const siteCategories = useSite().content.settings.categories;
  const categories = siteCategories.length ? siteCategories : FALLBACK_CATEGORIES;
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  // visits of each period of the Stats tab, null until known
  const [visitCounts, setVisitCounts] = useState<(number | null)[]>(PERIODS.map(() => null));
  const [loading, setLoading] = useState(true);
  const [editor, setEditor] = useState<Editor>(null);
  const [addMenu, setAddMenu] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [lastCategory, setLastCategory] = useState<string | null>(null);
  const stockTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const hideToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (!data.session) router.replace("/login");
      // This phone / computer belongs to the team: never count its visits in the stats.
      else markStaffDevice();
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (!newSession) router.replace("/login");
    });
    return () => listener.subscription.unsubscribe();
  }, [router]);

  const fetchProducts = useCallback(async () => {
    const { data, error } = await supabase.from("products").select("*").order("title");
    if (!error && data) setProducts(data as Product[]);
    setLoading(false);
  }, []);

  const fetchOrders = useCallback(async () => {
    const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    if (!error && data) setOrders(data as Order[]);
  }, []);

  const fetchPageViews = useCallback(async () => {
    // Counted by the database: a list would stop at 1000 rows
    const counts = await Promise.all(
      PERIODS.map(async ({ start }) => {
        const { count, error } = await supabase
          .from("page_views")
          .select("*", { count: "exact", head: true })
          .gte("created_at", start(new Date()).toISOString());
        return error ? null : count;
      }),
    );
    setVisitCounts(counts);
  }, []);

  useEffect(() => {
    if (!session) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from Supabase once signed in
    void fetchProducts();
    void fetchOrders();
    void fetchPageViews();
  }, [session, fetchProducts, fetchOrders, fetchPageViews]);

  const defaultCategory = lastCategory && categories.includes(lastCategory) ? lastCategory : categories[0];
  const rememberCategory = (c: string) => {
    setLastCategory(c);
    try {
      localStorage.setItem(LAST_CATEGORY_KEY, c);
    } catch {}
  };
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LAST_CATEGORY_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reading a saved preference after mount
      if (saved) setLastCategory(saved);
    } catch {}
  }, []);

  async function handleStatusChange(id: string, status: string) {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    await supabase.from("orders").update({ status }).eq("id", id);
  }

  async function handleDeleteOrder(id: string) {
    if (!confirm("Delete this order?")) return;
    const { error } = await supabase.from("orders").delete().eq("id", id);
    if (!error) setOrders((prev) => prev.filter((o) => o.id !== id));
  }

  async function handleDelete(p: Product) {
    if (!confirm(`Delete « ${p.title} »? This cannot be undone.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) return setToast(`Could not delete: ${error.message}`);
    setProducts((prev) => prev.filter((x) => x.id !== p.id));
    setToast("Product deleted");
  }

  /** + / − on the list: shown at once, saved half a second after the last tap. */
  function handleStock(p: Product, stock: number) {
    setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, stock } : x)));
    const timers = stockTimers.current;
    clearTimeout(timers.get(p.id));
    timers.set(
      p.id,
      setTimeout(async () => {
        timers.delete(p.id);
        const { error } = await supabase.from("products").update({ stock }).eq("id", p.id);
        setToast(error ? `Stock not saved: ${error.message}` : `Stock saved: ${p.title} → ${stock}`);
      }, 600)
    );
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  if (session === undefined || (session && loading)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    );
  }
  if (!session) return null;

  const pending = orders.filter((o) => o.status === "pending").length;
  const tabs: { key: Tab; label: string; icon: typeof Package; badge?: number }[] = [
    { key: "products", label: "Products", icon: Package },
    { key: "orders", label: "Orders", icon: ClipboardList, badge: pending },
    { key: "analytics", label: "Stats", icon: BarChart3 },
  ];

  return (
    <div className="min-h-[100dvh] bg-background pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-10">
      <header className="sticky top-0 z-30 bg-card/95 backdrop-blur-md border-b border-border pt-[env(safe-area-inset-top)]">
        <div className="h-14 md:h-16 max-w-6xl mx-auto px-4 flex items-center gap-2">
          <h1 className="font-bold text-[17px] md:text-lg text-foreground mr-auto" style={{ fontFamily: "var(--font-display-family)" }}>
            Glam4Less <span className="text-muted-foreground font-normal">Admin</span>
          </h1>
          <nav className="hidden md:flex items-center gap-1 mr-2">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`h-10 px-4 rounded-full text-sm font-medium flex items-center gap-2 ${tab === t.key ? "bg-foreground text-background" : "text-muted-foreground hover:bg-secondary"}`}
              >
                {t.label}
                {!!t.badge && <span className="min-w-5 h-5 px-1.5 rounded-full bg-amber-500 text-white text-[11px] font-bold flex items-center justify-center">{t.badge}</span>}
              </button>
            ))}
          </nav>
          <Link href="/admin/editeur" className="h-10 px-3 md:px-4 rounded-full border border-border text-sm font-medium flex items-center gap-1.5 hover:bg-secondary">
            <Palette size={17} />
            <span className="hidden sm:inline">Edit the site</span>
          </Link>
          <button onClick={handleLogout} className="w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground hover:bg-secondary" aria-label="Log out" title="Log out">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4">
        {tab === "products" && (
          <>
            <div className="hidden md:flex items-center gap-2 pt-5">
              <h2 className="text-xl font-bold text-foreground mr-auto">Products</h2>
              <button onClick={() => setEditor({ mode: "quick" })} className="h-11 px-4 rounded-full border border-border font-medium text-sm flex items-center gap-2 hover:bg-secondary">
                <ImagePlus size={17} /> Quick add from photos
              </button>
              <button onClick={() => setEditor({ mode: "new" })} className="h-11 px-5 rounded-full bg-foreground text-background font-semibold text-sm flex items-center gap-2">
                <Plus size={18} /> New product
              </button>
            </div>
            <ProductList
              products={products}
              categories={categories}
              onEdit={(p) => setEditor({ mode: "edit", product: p })}
              onDuplicate={(p) => setEditor({ mode: "copy", product: p })}
              onDelete={handleDelete}
              onStock={handleStock}
            />
          </>
        )}

        {tab === "orders" && (
          <>
            <h2 className="hidden md:block text-xl font-bold text-foreground pt-5">Orders</h2>
            <OrderList orders={orders} products={products} onStatus={handleStatusChange} onDelete={handleDeleteOrder} />
          </>
        )}

        {tab === "analytics" && (
          <div className="pt-4 md:pt-5">
            <h2 className="hidden md:block text-xl font-bold text-foreground mb-4">Stats</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {PERIODS.map(({ label, start }, i) => {
                const since = start(new Date());
                const visits = visitCounts[i] ?? 0;
                const periodOrders = statsSince(orders, since);
                const revenue = periodOrders.reduce((sum, o) => sum + o.total, 0);
                const conversion = visits > 0 ? (periodOrders.length / visits) * 100 : 0;
                return (
                  <div key={label} className="bg-card rounded-2xl border border-border p-4">
                    <h3 className="font-semibold text-foreground mb-3">{label}</h3>
                    <div className="grid grid-cols-3 sm:grid-cols-1 gap-3">
                      {[
                        { icon: Eye, name: "Visits", value: visitCounts[i] === null ? "–" : String(visits) },
                        { icon: ShoppingCart, name: "Orders", value: String(periodOrders.length), extra: visits > 0 ? `${conversion.toFixed(1)}%` : "" },
                        { icon: DollarSign, name: "Revenue", value: money(revenue) },
                      ].map(({ icon: Icon, name, value, extra }) => (
                        <div key={name} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            <Icon size={16} className="text-primary" />
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">{name}</p>
                            <p className="text-lg font-bold text-foreground leading-tight">
                              {value}
                              {extra && <span className="text-xs font-normal text-muted-foreground ml-1">({extra})</span>}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              A visit is counted when someone touches or scrolls the site (one per person every 30 minutes). Robots, test links and phones already signed in to this admin are not counted.
              {startOfMonth(new Date()) < BETTER_COUNT_SINCE && " Visits before December 28 also include some robots."}
            </p>
          </div>
        )}
      </main>

      {/* phone: + button */}
      {tab === "products" && (
        <button
          onClick={() => setAddMenu(true)}
          className="md:hidden fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 w-14 h-14 rounded-full bg-foreground text-background shadow-xl flex items-center justify-center active:scale-95"
          aria-label="Add products"
        >
          <Plus size={26} />
        </button>
      )}

      {addMenu && (
        <div className="fixed inset-0 z-40 bg-black/40 flex items-end md:hidden" onClick={() => setAddMenu(false)}>
          <div className="w-full bg-card rounded-t-3xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-1">
              <p className="font-bold text-[17px]">Add products</p>
              <button onClick={() => setAddMenu(false)} className="w-10 h-10 rounded-full flex items-center justify-center" aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <button onClick={() => { setAddMenu(false); setEditor({ mode: "quick" }); }} className="w-full rounded-2xl bg-foreground text-background p-4 flex items-center gap-3 text-left">
              <ImagePlus size={24} />
              <span>
                <span className="block font-semibold">Quick add from photos</span>
                <span className="block text-sm opacity-75">Several products at once: one photo each</span>
              </span>
            </button>
            <button onClick={() => { setAddMenu(false); setEditor({ mode: "new" }); }} className="w-full rounded-2xl bg-secondary p-4 flex items-center gap-3 text-left">
              <PencilLine size={24} />
              <span>
                <span className="block font-semibold">One product</span>
                <span className="block text-sm text-muted-foreground">With shades, promo price, description…</span>
              </span>
            </button>
          </div>
        </div>
      )}

      {/* phone: tab bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-card/95 backdrop-blur-md border-t border-border pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-4 h-16">
          {tabs.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)} className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${tab === t.key ? "text-foreground" : "text-muted-foreground"}`}>
              <t.icon size={23} strokeWidth={tab === t.key ? 2.2 : 1.7} />
              {t.label}
              {!!t.badge && <span className="absolute top-1.5 left-1/2 ml-2 min-w-5 h-5 px-1.5 rounded-full bg-amber-500 text-white text-[11px] font-bold flex items-center justify-center">{t.badge}</span>}
            </button>
          ))}
          <Link href="/admin/editeur" className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground">
            <Palette size={23} strokeWidth={1.7} />
            Site
          </Link>
        </div>
      </nav>

      {(editor?.mode === "new" || editor?.mode === "edit" || editor?.mode === "copy") && (
        <ProductForm
          key={editor.mode === "new" ? "new" : `${editor.mode}-${editor.product.id}`}
          categories={categories}
          product={editor.mode === "edit" ? editor.product : null}
          template={editor.mode === "copy" ? editor.product : null}
          defaultCategory={defaultCategory}
          onClose={() => setEditor(null)}
          onSaved={(title, another) => {
            void fetchProducts();
            setToast(`Saved: ${title}`);
            if (!another) setEditor(null);
          }}
          onCategory={rememberCategory}
        />
      )}
      {editor?.mode === "quick" && (
        <QuickAdd
          categories={categories}
          defaultCategory={defaultCategory}
          onClose={() => setEditor(null)}
          onDone={(n) => {
            setEditor(null);
            void fetchProducts();
            setToast(`${n} product${n > 1 ? "s" : ""} added`);
          }}
          onCategory={rememberCategory}
        />
      )}
      {toast && <Toast message={toast} onDone={hideToast} />}
    </div>
  );
}
