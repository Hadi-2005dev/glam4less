"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, Heart, Menu, Search, ShoppingBag, SlidersHorizontal, User, X } from "lucide-react";
import type { HeaderConfig, LinkTarget, NavItem } from "@/lib/site/types";
import { useFavorites } from "@/lib/favorites";
import { NAV_EVENT, type NavAction } from "./site/BottomNav";
import { cssColor } from "@/lib/site/colors";
import { fontFamilyCss } from "@/lib/site/fonts";
import { RichTextView } from "@/lib/site/richtext";
import { hashKey, useRevision } from "@/lib/site/revision";
import { pagePath } from "@/lib/site/tree";
import { useCart } from "../context/CartContext";
import { MenuDrawer } from "./MenuDrawer";
import { useSite } from "./site/SiteProvider";
import { SmartLink } from "./site/SmartLink";
import { T } from "./site/T";

const HOME_LINK: LinkTarget = { type: "page", value: "home" };

function target(part: string, label: string) {
  return { "data-g4l-target": `header:${part}`, "data-g4l-label": label };
}

function headerVars(h: HeaderConfig): CSSProperties {
  return {
    "--hd-bg": cssColor(h.bg),
    "--hd-nav-bg": cssColor(h.navBg),
    "--hd-color": cssColor(h.color),
    "--hd-active": cssColor(h.activeColor),
    "--hd-icon": cssColor(h.iconColor),
    "--hd-badge-bg": cssColor(h.badgeBg),
    "--hd-badge-color": cssColor(h.badgeColor),
    "--hd-h": `${h.height}px`,
    "--hd-mh": `${h.mobileHeight}px`,
    "--hd-logo-h": `${h.logo.height}px`,
    "--hd-logo-mh": `${h.logo.mobileHeight}px`,
    "--hd-logo-fs": `${h.logo.size || 48}px`,
    "--hd-logo-mfs": `${h.logo.mobileSize || 28}px`,
    "--hd-fs": `${h.navFontSize}px`,
    "--hd-font": fontFamilyCss(h.navFontFamily) ?? "inherit",
    "--hd-gap": `${h.navGap}px`,
  } as CSSProperties;
}

/** Thin announcement bar above the header. */
export function TopBar() {
  const { content, tokens, editing } = useSite();
  const tb = content.header.topbar;
  const revision = useRevision("header:topbar");
  const extra = (tb.more ?? []).filter((m) => m.trim());
  const count = 1 + extra.length;
  const [index, setIndex] = useState(0);

  // Several messages: show them one after the other (not while editing the page).
  useEffect(() => {
    if (count < 2 || editing || tb.marquee) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 4500);
    return () => clearInterval(timer);
  }, [count, editing, tb.marquee]);

  if (!tb.show) return null;

  const style = {
    background: cssColor(tb.bg),
    color: cssColor(tb.color),
    "--tb-fs": `${tb.fontSize}px`,
    "--tb-mfs": `${tb.mobileFontSize}px`,
  } as CSSProperties;

  const heart = tb.showHeart && (
    <>
      {" "}
      <Heart size={12} className="inline -mt-0.5" strokeWidth={2} />
    </>
  );
  const message = (i: number) => (
    <>
      <RichTextView text={i === 0 ? tb.text : extra[i - 1]} tokens={tokens} />
      {heart}
    </>
  );

  if (tb.marquee) {
    const items = Array.from({ length: count < 3 ? 3 : count }, (_, i) => i % count);
    const copy = (hidden: boolean) => (
      <span className="g4l-marquee-copy" aria-hidden={hidden || undefined}>
        {items.map((m, i) => (
          <span key={i} className="g4l-marquee-item">
            {message(m)}
          </span>
        ))}
      </span>
    );
    return (
      <div className="g4l-topbar g4l-marquee font-medium py-1.5 md:py-2 tracking-wide" style={style} {...target("topbar", "Bandeau du haut")}>
        <SmartLink link={tb.link} className="g4l-marquee-track" fallback="div">
          {copy(false)}
          {copy(true)}
        </SmartLink>
      </div>
    );
  }

  const current = editing ? 0 : index % count;
  return (
    <div className="g4l-topbar font-medium text-center py-1.5 md:py-2 tracking-wide" style={style} {...target("topbar", "Bandeau du haut")}>
      <SmartLink link={tb.link} fallback="span" style={{ color: "inherit" }}>
        {current === 0 ? (
          <span key={`${revision}-${hashKey(tb.text)}`} data-edit-text={editing ? "1" : undefined} data-edit-rich="1" className={count > 1 ? "g4l-tb-msg" : undefined}>
            <RichTextView text={tb.text} tokens={tokens} />
          </span>
        ) : (
          <span key={`more-${current}`} className="g4l-tb-msg">
            <RichTextView text={extra[current - 1]} tokens={tokens} />
          </span>
        )}
        {heart}
      </SmartLink>
    </div>
  );
}

/** Computers only: phones have it in the bottom bar */
function FavoritesLink({ className = "", size }: { className?: string; size: number }) {
  const { t } = useSite();
  const n = useFavorites().length;
  return (
    <Link href="/favorites" aria-label={t("nav.favorites")} className={`relative w-10 h-10 items-center justify-center ${className}`}>
      <Heart size={size} strokeWidth={1.5} />
      {n > 0 && (
        <span className="absolute top-0 -right-0.5 min-w-5 h-5 px-1 g4l-hd-badge rounded-full text-[10px] font-bold flex items-center justify-center">{n}</span>
      )}
    </Link>
  );
}

function CartIconButton({ onClick }: { onClick?: () => void }) {
  const { totalItems } = useCart();
  const { t } = useSite();
  const cls = "relative w-10 h-10 flex items-center justify-center g4l-hd-icon transition-colors";
  const inner = (
    <>
      <ShoppingBag size={26} strokeWidth={1.5} />
      <span className="absolute top-0 -right-0.5 min-w-5 h-5 px-1 g4l-hd-badge rounded-full text-[10px] font-bold flex items-center justify-center">
        {totalItems}
      </span>
    </>
  );
  if (onClick) {
    return (
      <button onClick={onClick} aria-label={t("cart.open")} className={cls} {...target("icons", "Icônes")}>
        {inner}
      </button>
    );
  }
  return (
    <Link href="/?cart=open" aria-label={t("cart.open")} className={cls} {...target("icons", "Icônes")}>
      {inner}
    </Link>
  );
}

/** Shop logo: an image, or the shop name written with a font (one letter can have its own color). */
function HeaderLogo({ mobile = false }: { mobile?: boolean }) {
  const { content, tokens, editing } = useSite();
  const lg = content.header.logo;
  const revision = useRevision("header:logo");
  if (lg.mode === "text") {
    return (
      <span
        className={`${mobile ? "g4l-hd-logotext-m" : "g4l-hd-logotext-d"} block whitespace-nowrap leading-none`}
        style={{
          fontFamily: fontFamilyCss(lg.font) ?? "var(--font-display-family)",
          fontWeight: lg.weight || 400,
          letterSpacing: lg.letterSpacing ? `${lg.letterSpacing}px` : undefined,
          color: cssColor(lg.color),
        }}
      >
        <span key={`${revision}-${hashKey(lg.text)}`} data-edit-text={editing ? "1" : undefined} data-edit-rich="1">
          <RichTextView text={lg.text} tokens={tokens} />
        </span>
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={lg.src} alt={lg.alt} className={`${mobile ? "g4l-hd-logo-m" : "g4l-hd-logo-d"} w-auto`} draggable={false} />
  );
}

function AccountButton() {
  const { content, t } = useSite();
  return (
    <SmartLink
      link={content.header.accountLink}
      className="w-10 h-10 flex items-center justify-center g4l-hd-icon transition-colors"
      ariaLabel={t("orders.title")}
      attrs={target("icons", "Icônes")}
    >
      <User size={26} strokeWidth={1.5} />
    </SmartLink>
  );
}

function NavLabel({ item }: { item: { id: string; label: string } }) {
  const revision = useRevision(`header:nav:${item.id}`);
  return (
    <span key={`${revision}-${hashKey(item.label)}`} data-edit-text="1">
      {item.label}
    </span>
  );
}

export type MainHeaderProps = {
  /** Home page only: live search and current category. */
  search?: string;
  setSearch?: (s: string) => void;
  category?: string;
  /** Show the search field under the mobile header (home catalog). */
  showMobileSearch?: boolean;
  onCartClick?: () => void;
};

/** The shop header: top bar, centered logo, menu with dropdowns, mobile bar. */
export function MainHeader({ search, setSearch, category, showMobileSearch = false, onCartClick }: MainHeaderProps) {
  const { content, t } = useSite();
  const h = content.header;
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState("");
  const isHome = pathname === "/";
  const liveSearch = setSearch !== undefined;
  const searchValue = liveSearch ? search ?? "" : localSearch;
  const setSearchValue = liveSearch ? setSearch : setLocalSearch;
  const desktopSearchVisible = h.showSearch && (searchOpen || searchValue !== "");
  const currentCategory = category ?? "All";

  const linkActive = (l: LinkTarget): boolean => {
    if (l.type === "page") {
      const key = l.value || "home";
      if (key === "home") return isHome && currentCategory === "All";
      return pathname === pagePath(key);
    }
    if (l.type === "category") return isHome && currentCategory === (l.value || "All");
    return false;
  };
  const isActive = (item: NavItem) =>
    item.children?.length ? item.children.some((c) => linkActive(c.link)) || linkActive(item.link) : linkActive(item.link);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (liveSearch) return;
    const q = localSearch.trim();
    router.push(q ? `/?search=${encodeURIComponent(q)}` : "/?category=All");
  };

  // Close hover/focus dropdowns after a pick.
  const blurAfterPick = () => setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 0);

  const navLinkClass = (active: boolean) => `g4l-hd-link relative py-3 whitespace-nowrap transition-colors${active ? " is-active" : ""}`;

  return (
    <div className="g4l-header" style={headerVars(h)}>
      <TopBar />

      {/* Desktop: logo row (scrolls away) */}
      <div className="hidden md:block g4l-hd-row" {...target("main", "En-tête")}>
        <div className="relative flex items-center justify-between px-8 lg:px-12 g4l-hd-row-inner">
          {h.showSearch ? (
            <button
              onClick={() => setSearchOpen((o) => !o)}
              aria-label="Search"
              className="w-10 h-10 flex items-center justify-center g4l-hd-icon transition-colors"
              {...target("icons", "Icônes")}
            >
              <Search size={26} strokeWidth={1.5} />
            </button>
          ) : (
            <span className="w-10 h-10" />
          )}

          <SmartLink
            link={HOME_LINK}
            className="absolute left-1/2 -translate-x-1/2"
            ariaLabel={`${content.settings.siteName} home`}
            attrs={target("logo", "Logo")}
          >
            <HeaderLogo />
          </SmartLink>

          <div className="flex items-center gap-3">
            {h.showAccount && <AccountButton />}
            <FavoritesLink size={25} className="flex g4l-hd-icon transition-colors" />
            <CartIconButton onClick={onCartClick} />
          </div>
        </div>
      </div>

      {/* Desktop: menu row */}
      <nav
        className={`hidden md:block ${h.sticky ? "sticky top-0" : "relative"} z-40 g4l-hd-nav backdrop-blur-md border-b border-glam-line/15`}
        {...target("nav", "Menu")}
      >
        <div className="flex items-center justify-center g4l-hd-navrow px-6">
          {h.nav.map((item) => {
            const active = isActive(item);
            if (item.children?.length) {
              return (
                <div key={item.id} className="relative group" {...target(`nav:${item.id}`, `Menu : ${item.label}`)}>
                  {item.link.type === "none" ? (
                    <button className={`${navLinkClass(active)} flex items-center gap-1`}>
                      <NavLabel item={item} />
                      <ChevronDown size={14} className="transition-transform group-hover:rotate-180" />
                    </button>
                  ) : (
                    <SmartLink link={item.link} className={`${navLinkClass(active)} flex items-center gap-1`} fallback="span">
                      <NavLabel item={item} />
                      <ChevronDown size={14} className="transition-transform group-hover:rotate-180" />
                    </SmartLink>
                  )}
                  <div
                    className="absolute left-1/2 -translate-x-1/2 top-full hidden group-hover:block group-focus-within:block z-50"
                    onClick={blurAfterPick}
                  >
                    <div className="bg-white rounded-xl shadow-lg border border-border py-2 min-w-40">
                      {item.children.map((child) => (
                        <SmartLink
                          key={child.id}
                          link={child.link}
                          className={`block w-full text-left px-4 py-2 text-sm hover:bg-secondary transition-colors whitespace-nowrap ${
                            linkActive(child.link) ? "text-glam-accent font-semibold" : "text-glam-ink"
                          }`}
                          attrs={target(`nav:${child.id}`, `Menu : ${child.label}`)}
                        >
                          <NavLabel item={child} />
                        </SmartLink>
                      ))}
                    </div>
                  </div>
                </div>
              );
            }
            return (
              <SmartLink
                key={item.id}
                link={item.link}
                className={navLinkClass(active)}
                fallback="span"
                attrs={target(`nav:${item.id}`, `Menu : ${item.label}`)}
              >
                <NavLabel item={item} />
              </SmartLink>
            );
          })}
        </div>

        {desktopSearchVisible && (
          <form className="px-6 pb-3 flex justify-center" onSubmit={submitSearch}>
            <div className="relative w-full max-w-md">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                autoFocus
                type="text"
                placeholder={t("catalog.searchPlaceholder")}
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className="w-full pl-9 pr-9 py-2 bg-white rounded-full text-sm outline-none focus:ring-2 focus:ring-primary/30 text-foreground placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchValue("");
                  setSearchOpen(false);
                }}
                aria-label="Close search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X size={15} />
              </button>
            </div>
          </form>
        )}
      </nav>

      {/* Mobile header */}
      <header
        className={`md:hidden ${h.sticky ? "sticky top-0" : "relative"} z-40 g4l-hd-mobile backdrop-blur-md border-b border-glam-line/15 ${
          h.shadow ? "shadow-sm" : ""
        }`}
        {...target("main", "En-tête")}
      >
        <div className="flex items-center justify-between px-3 g4l-hd-mobile-inner">
          <button
            onClick={() => setMenuOpen(true)}
            className="w-10 h-10 flex items-center justify-center g4l-hd-icon-m"
            aria-label="Open menu"
            {...target("icons", "Icônes")}
          >
            <Menu size={24} strokeWidth={1.5} />
          </button>
          <SmartLink link={HOME_LINK} ariaLabel={`${content.settings.siteName} home`} attrs={target("logo", "Logo")}>
            <HeaderLogo mobile />
          </SmartLink>
          <CartIconButton onClick={onCartClick} />
        </div>
        {showMobileSearch && h.showSearch && liveSearch && (
          <div className="px-4 pb-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                id="g4l-search"
                type="text"
                placeholder={t("catalog.searchPlaceholder")}
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-white rounded-full text-sm outline-none focus:ring-2 focus:ring-primary/30 text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>
        )}
      </header>

      <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
    </div>
  );
}

/** Category chips shown above the catalog on phones. */
export function CategoryPills({
  category,
  onPick,
  onFilters,
  filterCount = 0,
}: {
  category: string;
  onPick: (c: string) => void;
  onFilters?: () => void;
  filterCount?: number;
}) {
  const { content, t } = useSite();
  const h = content.header;
  if (!h.mobileCategoryPills) return null;
  const cats = ["All", ...content.settings.categories];
  return (
    <div className="md:hidden px-4 py-3 flex gap-2 overflow-x-auto" style={{ scrollbarWidth: "none" }} {...target("pills", "Catégories (téléphone)")}>
      {onFilters && (
        <button
          onClick={onFilters}
          aria-label={t("filter.button")}
          className="relative shrink-0 w-10 rounded-full border border-foreground/80 text-foreground flex items-center justify-center"
        >
          <SlidersHorizontal size={16} />
          {filterCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              {filterCount}
            </span>
          )}
        </button>
      )}
      {cats.map((cat) => {
        const active = category === cat;
        return (
          <button
            key={cat}
            onClick={() => onPick(cat)}
            className="shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors"
            style={{
              background: cssColor(active ? h.pillActiveBg : h.pillBg),
              color: cssColor(active ? h.pillActiveColor : h.pillColor),
            }}
          >
            {cat === "All" ? <T k="catalog.allCategories" /> : cat}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Plain header of the secondary pages: "Back to shop" on the left (about,
 * shipping, order tracking), the small logo + shop name in the middle and
 * search + cart on the right. The product page ("brand") has no back link
 * (the page has its own).
 */
export function SimpleHeader({ variant = "back" }: { variant?: "back" | "brand" }) {
  const { content, t } = useSite();
  const { totalItems } = useCart();
  const router = useRouter();
  const s = content.header.simple;
  const lg = content.header.logo;
  const revision = useRevision("header:simple");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const style = {
    background: `color-mix(in oklab, ${cssColor(s.bg) ?? "var(--card)"} 95%, transparent)`,
  } as CSSProperties;
  const showBrand = variant === "brand" || s.showLogo;

  // "Search" of the bottom bar
  useEffect(() => {
    const onNav = (e: Event) => {
      if ((e as CustomEvent<NavAction>).detail !== "search" || !s.showIcons) return;
      e.preventDefault();
      setSearchOpen(true);
    };
    window.addEventListener(NAV_EVENT, onNav);
    return () => window.removeEventListener(NAV_EVENT, onNav);
  }, [s.showIcons]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/?search=${encodeURIComponent(q)}` : "/?category=All");
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md border-b border-border" style={style} {...target("simple", "En-tête simple")}>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 md:px-6 lg:px-10 h-16">
        <div className="min-w-0">
          {variant === "back" && (
            <Link
              href="/"
              aria-label={s.backLabel}
              className="g4l-simple-back inline-flex items-center gap-1.5 min-h-10 text-sm transition-colors max-w-full"
              style={{ "--simple-color": cssColor(s.color) } as CSSProperties}
            >
              <ChevronLeft size={showBrand ? 20 : 16} className="shrink-0" />
              <span key={`${revision}-${hashKey(s.backLabel)}`} data-edit-text="1" className={`truncate ${showBrand ? "hidden sm:inline" : ""}`}>
                {s.backLabel}
              </span>
            </Link>
          )}
        </div>

        <div>
          {showBrand && (
            <Link
              href="/"
              aria-label={`${content.settings.siteName} home`}
              className="block"
              style={
                {
                  // same logo as the home page header, at its phone size
                  "--hd-logo-mfs": `clamp(${lg.mobileSize || 28}px, 4vw, ${Math.round((lg.mobileSize || 28) * 1.2)}px)`,
                  "--hd-logo-mh": `${Math.min(lg.mobileHeight || 44, 48)}px`,
                } as CSSProperties
              }
              {...target("logo", "Logo")}
            >
              <HeaderLogo mobile />
            </Link>
          )}
        </div>

        <div className="flex items-center justify-end gap-1">
          {s.showIcons && (
            <>
              <button
                type="button"
                onClick={() => setSearchOpen((o) => !o)}
                aria-label={t("catalog.searchPlaceholder")}
                className="w-10 h-10 flex items-center justify-center text-foreground hover:opacity-70 transition-opacity"
              >
                <Search size={21} strokeWidth={1.6} />
              </button>
              <FavoritesLink size={21} className="hidden md:flex text-foreground hover:opacity-70 transition-opacity" />
              <Link href="/?cart=open" aria-label={t("cart.open")} className="relative w-10 h-10 flex items-center justify-center text-foreground hover:opacity-70 transition-opacity">
                <ShoppingBag size={21} strokeWidth={1.6} />
                {totalItems > 0 && (
                  <span className="absolute top-0.5 right-0 min-w-4 h-4 px-1 bg-foreground text-background rounded-full text-[9px] font-bold flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </Link>
            </>
          )}
        </div>
      </div>

      {searchOpen && (
        <form onSubmit={submit} className="px-4 pb-3 md:px-6 lg:px-10 flex justify-center">
          <div className="relative w-full max-w-md">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("catalog.searchPlaceholder")}
              className="w-full pl-9 pr-4 py-2.5 bg-white rounded-full text-sm outline-none border border-border focus:ring-2 focus:ring-primary/20 text-foreground placeholder:text-muted-foreground"
            />
          </div>
        </form>
      )}
    </header>
  );
}
