"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X, Search, Instagram, Users, Facebook } from "lucide-react";
import { SiteIcon, TikTokGlyph } from "@/lib/site/icons";
import { safeHref } from "@/lib/site/links";
import { useSite } from "./site/SiteProvider";
import { SmartLink } from "./site/SmartLink";

export function MenuDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { content, t } = useSite();
  const d = content.header.drawer;
  const s = content.settings;
  const [searchValue, setSearchValue] = useState("");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(searchValue.trim() ? `/?search=${encodeURIComponent(searchValue.trim())}` : "/");
    onClose();
  };

  const socials = [
    { href: s.instagramUrl, icon: <Instagram size={20} />, label: "Instagram" },
    { href: s.communityUrl, icon: <Users size={20} />, label: "WhatsApp community" },
    { href: s.tiktokUrl, icon: <TikTokGlyph size={20} />, label: "TikTok" },
    { href: s.facebookUrl, icon: <Facebook size={20} />, label: "Facebook" },
  ].filter((x) => x.href && safeHref(x.href));

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/30 backdrop-blur-[1px] z-50" onClick={onClose} />}
      <div
        className={`fixed top-0 left-0 h-full w-80 max-w-[85vw] bg-card shadow-2xl z-50 flex flex-col transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        data-g4l-target="header:drawer"
        data-g4l-label="Menu téléphone"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <span className="text-lg font-bold text-primary" style={{ fontFamily: "var(--font-display-family)" }}>
            {d.title}
          </span>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors p-1">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSearchSubmit} className="px-5 py-4 border-b border-border shrink-0">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder={t("catalog.searchPlaceholder")}
              className="w-full pl-9 pr-4 py-2.5 bg-secondary rounded-full text-sm outline-none focus:ring-2 focus:ring-primary/30 text-foreground placeholder:text-muted-foreground"
            />
          </div>
        </form>

        <nav className="flex-1 overflow-y-auto px-3 py-3" style={{ scrollbarWidth: "none" }}>
          {d.showCategories && (
            <>
              <p className="px-2 mb-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{d.categoriesTitle}</p>
              {["All", ...s.categories].map((cat) => (
                <Link
                  key={cat}
                  href={`/?category=${encodeURIComponent(cat)}`}
                  onClick={onClose}
                  className="block px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-secondary transition-colors"
                >
                  {cat === "All" ? d.allLabel : cat}
                </Link>
              ))}
              {d.links.length > 0 && <div className="my-3 border-t border-border" />}
            </>
          )}

          {d.links.map((l) => (
            <div key={l.id} onClick={onClose}>
              <SmartLink
                link={l.link}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-secondary transition-colors"
              >
                {l.icon && <SiteIcon name={l.icon} size={16} />}
                {l.label}
              </SmartLink>
            </div>
          ))}
        </nav>

        {socials.length > 0 && (
          <div className="px-5 py-4 border-t border-border flex items-center gap-4 shrink-0">
            {socials.map((x) => (
              <a
                key={x.label}
                href={safeHref(x.href)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={x.label}
                className="text-muted-foreground hover:text-primary transition-colors"
              >
                {x.icon}
              </a>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
