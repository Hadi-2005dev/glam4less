"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import type { LinkTarget } from "@/lib/site/types";
import { resolveLink, type ResolvedLink } from "@/lib/site/links";
import { useSite } from "./SiteProvider";

/** In-page behaviour of the home page (scroll to products, filter a category). */
export type HomeNav = {
  goProducts: () => void;
  goCategory: (category: string) => void;
  goHome: () => void;
  /** Filters of the shop, "/?..." */
  goUrl: (href: string) => void;
};
export const HomeNavContext = createContext<HomeNav | null>(null);

export function useLinkHandler() {
  const { content } = useSite();
  const nav = useContext(HomeNavContext);
  return (link: LinkTarget | undefined): { resolved: ResolvedLink | null; onClick?: (e: React.MouseEvent) => void } => {
    const resolved = resolveLink(link, content.settings);
    if (!resolved) return { resolved: null };
    const action = resolved.action;
    if (nav && action) {
      return {
        resolved,
        onClick: (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          if (action.kind === "products") nav.goProducts();
          else if (action.kind === "category") nav.goCategory(action.category);
          else nav.goHome();
        },
      };
    }
    // A filtered list opened from the home page itself ("/?only=sale")
    if (nav && !resolved.external && !resolved.newTab && resolved.href.startsWith("/?")) {
      return {
        resolved,
        onClick: (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          nav.goUrl(resolved.href);
        },
      };
    }
    return { resolved };
  };
}

/** Renders an <a> (or next/link) for a link target, or a plain element without one. */
export function SmartLink({
  link,
  className,
  style,
  children,
  fallback = "div",
  attrs,
  ariaLabel,
}: {
  link: LinkTarget | undefined;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  fallback?: "div" | "span";
  attrs?: Record<string, string | undefined>;
  ariaLabel?: string;
}) {
  const handle = useLinkHandler();
  const { resolved, onClick } = handle(link);
  if (!resolved) {
    const Tag = fallback;
    return (
      <Tag className={className} style={style} {...attrs}>
        {children}
      </Tag>
    );
  }
  if (resolved.external) {
    return (
      <a
        href={resolved.href}
        className={className}
        style={style}
        target={resolved.newTab ? "_blank" : undefined}
        rel={resolved.newTab ? "noopener noreferrer" : undefined}
        aria-label={ariaLabel}
        {...attrs}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={resolved.href} className={className} style={style} onClick={onClick} aria-label={ariaLabel} {...attrs}>
      {children}
    </Link>
  );
}

/** Click handler for containers that act as a link (avoids nested <a>). */
export function useContainerLink(link: LinkTarget | undefined) {
  const handle = useLinkHandler();
  const router = useRouter();
  const { resolved, onClick } = handle(link);
  if (!resolved) return null;
  return {
    role: "link",
    tabIndex: 0,
    style: { cursor: "pointer" } as CSSProperties,
    onClick: (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest("a,button")) return;
      if (onClick) return onClick(e);
      if (resolved.external || resolved.newTab) window.open(resolved.href, resolved.newTab ? "_blank" : "_self", "noopener");
      else router.push(resolved.href);
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key !== "Enter") return;
      if (resolved.external || resolved.newTab) window.open(resolved.href, resolved.newTab ? "_blank" : "_self", "noopener");
      else router.push(resolved.href);
    },
  };
}
