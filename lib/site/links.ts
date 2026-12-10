import type { LinkTarget, Settings } from "./types";
import { pagePath } from "./tree";

export type ResolvedLink = {
  href: string;
  external: boolean;
  newTab: boolean;
  /** Special in-page behaviour handled by the home page when present. */
  action?: { kind: "products" } | { kind: "category"; category: string } | { kind: "home" };
};

export function whatsappNumber(settings: Settings) {
  const fromSettings = (settings.whatsappNumber || "").replace(/[^\d]/g, "");
  return fromSettings || (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "");
}

export function safeHref(url: string) {
  const u = url.trim();
  if (!u) return "";
  if (/^(https?:|mailto:|tel:|\/|#|\?)/i.test(u)) return u;
  if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return ""; // javascript:, data: ...
  return `https://${u}`;
}

export function resolveLink(link: LinkTarget | undefined, settings: Settings): ResolvedLink | null {
  if (!link || link.type === "none") return null;
  const v = (link.value ?? "").trim();
  switch (link.type) {
    case "url": {
      const href = safeHref(v);
      if (!href) return null;
      const external = /^https?:/i.test(href);
      return { href, external, newTab: link.newTab ?? external };
    }
    case "page": {
      const key = v || "home";
      return {
        href: pagePath(key),
        external: false,
        newTab: false,
        action: key === "home" ? { kind: "home" } : undefined,
      };
    }
    case "category":
      return {
        href: `/?category=${encodeURIComponent(v || "All")}`,
        external: false,
        newTab: false,
        action: { kind: "category", category: v || "All" },
      };
    case "products":
      return { href: "/?category=All#products", external: false, newTab: false, action: { kind: "products" } };
    case "product":
      return v ? { href: `/product/${encodeURIComponent(v)}`, external: false, newTab: false } : null;
    case "whatsapp": {
      const num = whatsappNumber(settings);
      const text = v ? `?text=${encodeURIComponent(v)}` : "";
      return { href: `https://wa.me/${num}${text}`, external: true, newTab: link.newTab ?? true };
    }
    case "instagram":
      return settings.instagramUrl
        ? { href: safeHref(settings.instagramUrl), external: true, newTab: link.newTab ?? true }
        : null;
    case "tiktok":
      return settings.tiktokUrl ? { href: safeHref(settings.tiktokUrl), external: true, newTab: link.newTab ?? true } : null;
    case "facebook":
      return settings.facebookUrl ? { href: safeHref(settings.facebookUrl), external: true, newTab: link.newTab ?? true } : null;
    case "phone":
      return v ? { href: `tel:${v.replace(/[^\d+]/g, "")}`, external: true, newTab: false } : null;
    case "email":
      return v ? { href: `mailto:${v}`, external: true, newTab: false } : null;
    default:
      return null;
  }
}

export const LINK_TYPE_LABELS: { value: LinkTarget["type"]; label: string }[] = [
  { value: "none", label: "Aucun lien" },
  { value: "products", label: "Aller aux produits" },
  { value: "category", label: "Une catégorie" },
  { value: "page", label: "Une page du site" },
  { value: "product", label: "Un produit" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "facebook", label: "Facebook" },
  { value: "url", label: "Adresse web (URL)" },
  { value: "phone", label: "Téléphone" },
  { value: "email", label: "E-mail" },
];
