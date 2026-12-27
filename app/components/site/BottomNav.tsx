"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, House, Search, ShoppingBag } from "lucide-react";
import { useFavorites } from "@/lib/favorites";
import { useCart } from "../../context/CartContext";
import { useSite } from "./SiteProvider";
import { T } from "./T";

/**
 * Bar at the bottom of the screen on phones. It lives in the layout, so it stays still while
 * pages change. A page that can do better than a plain link (the home page opens its cart, a
 * header opens its search) answers the event with preventDefault().
 */
export type NavAction = "home" | "search" | "cart";
export const NAV_EVENT = "g4l:nav";
const handledByPage = (action: NavAction) => !window.dispatchEvent(new CustomEvent<NavAction>(NAV_EVENT, { detail: action, cancelable: true }));

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">{n}</span>;
}

export function BottomNav() {
  const path = usePathname();
  const router = useRouter();
  const { content } = useSite();
  const { totalItems } = useCart();
  const favorites = useFavorites();
  if (content.header.mobileBar === false || path.startsWith("/admin") || path.startsWith("/login")) return null;

  const cls = (active: boolean) => `flex-1 h-14 flex flex-col items-center justify-center gap-1 text-[11px] ${active ? "font-semibold text-foreground" : "text-foreground/65"}`;
  const go = (action: NavAction, href: string) => {
    if (!handledByPage(action)) router.push(href);
  };

  return (
    <div className="g4l-bottom-nav md:hidden">
      {/* keeps the end of the page above the bar */}
      <div className="h-14" style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }} />
      <nav className="fixed inset-x-0 bottom-0 z-20 bg-background border-t border-foreground/10 flex" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
        <button type="button" onClick={() => go("home", "/")} className={cls(path === "/")}>
          <House size={21} strokeWidth={1.6} />
          <T k="nav.home" />
        </button>
        <button type="button" onClick={() => go("search", "/?category=All")} className={cls(false)}>
          <Search size={21} strokeWidth={1.6} />
          <T k="nav.search" />
        </button>
        <Link href="/favorites" className={cls(path === "/favorites")}>
          <span className="relative">
            <Heart size={21} strokeWidth={1.6} />
            <Badge n={favorites.length} />
          </span>
          <T k="nav.favorites" />
        </Link>
        <button type="button" onClick={() => go("cart", "/?cart=open")} className={cls(false)}>
          <span className="relative">
            <ShoppingBag size={21} strokeWidth={1.6} />
            <Badge n={totalItems} />
          </span>
          <T k="nav.cart" />
        </button>
      </nav>
    </div>
  );
}
