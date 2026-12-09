// The site exactly as it was hand-coded before the editor existed. Used until
// something is published, and as the fallback for any missing piece.
import type { HeaderConfig, Node, PageDoc, Settings, SiteContent, Theme } from "./types";
import { DEFAULT_TEXTS } from "./texts";

export const DEFAULT_THEME: Theme = {
  colors: {
    background: "#fef5f7",
    foreground: "#2a1520",
    card: "#ffffff",
    cardForeground: "#2a1520",
    primary: "#c84b6e",
    primaryForeground: "#ffffff",
    secondary: "#fdeaee",
    secondaryForeground: "#2a1520",
    muted: "#f5e4ea",
    mutedForeground: "#8b6070",
    accent: "#f0afc0",
    accentForeground: "#2a1520",
    border: "rgba(200, 75, 110, 0.13)",
    destructive: "#d4183d",
    glamTopbar: "#e88faf",
    glamHeader: "#f9c0d3",
    glamSection: "#fbd5e4",
    glamInk: "#1c000c",
    glamAccent: "#be4572",
    glamLine: "#9a5874",
  },
  fonts: { display: "Playfair Display", sans: "DM Sans", script: "Great Vibes" },
  radius: 16,
  baseFontSize: 16,
  buttonRadius: 999,
};

export const DEFAULT_SETTINGS: Settings = {
  siteName: "Glam4Less",
  whatsappNumber: "",
  instagramUrl: "https://www.instagram.com/glam4less.lb/",
  communityUrl: "https://chat.whatsapp.com/DXT76PWDbKLExLyosyLAiz",
  tiktokUrl: "",
  facebookUrl: "",
  email: "",
  phone: "",
  deliveryFee: 3,
  freeDeliveryThreshold: 25,
  currency: "$",
  categories: ["Lips", "Eyes", "Face", "Skincare", "Sets", "Body Mist", "Perfumes", "Body Care"],
  seoTitle: "Glam4Less",
  seoDescription: "Feel Beautiful, Pay Less.",
  productCard: {
    radius: 16,
    showRating: true,
    showCategory: true,
    showBadges: true,
    showAddButton: true,
    imageRatio: "1/1",
    imageFit: "cover",
    bg: "var(--card)",
    titleColor: "var(--foreground)",
    priceColor: "var(--primary)",
    buttonBg: "var(--primary)",
    buttonColor: "var(--primary-foreground)",
    shadow: "sm",
    hover: "zoom",
  },
};

export const DEFAULT_HEADER: HeaderConfig = {
  topbar: {
    show: true,
    text: [{ t: "✦ Free", c: "#ffffff" }, { t: " Delivery on Orders Above {threshold}" }],
    bg: "var(--glam-topbar)",
    color: "var(--glam-ink)",
    fontSize: 14,
    mobileFontSize: 11,
    showHeart: true,
    link: { type: "none" },
    marquee: false,
  },
  logo: { src: "/redesign/logo.png", alt: "Glam4Less Lebanon", height: 96, mobileHeight: 44 },
  bg: "var(--glam-header)",
  navBg: "var(--glam-header)",
  color: "var(--glam-ink)",
  activeColor: "var(--glam-ink)",
  iconColor: "var(--glam-ink)",
  badgeBg: "var(--glam-ink)",
  badgeColor: "#ffffff",
  height: 112,
  mobileHeight: 64,
  navFontSize: 15,
  navFontFamily: "theme:sans",
  navGap: 48,
  sticky: true,
  showSearch: true,
  shadow: true,
  nav: [
    { id: "nav-home", label: "Home", link: { type: "page", value: "home" } },
    { id: "nav-all", label: "Shop All", link: { type: "products" } },
    {
      id: "nav-makeup",
      label: "Makeup",
      link: { type: "none" },
      children: [
        { id: "nav-lips", label: "Lips", link: { type: "category", value: "Lips" } },
        { id: "nav-eyes", label: "Eyes", link: { type: "category", value: "Eyes" } },
        { id: "nav-face", label: "Face", link: { type: "category", value: "Face" } },
      ],
    },
    { id: "nav-skincare", label: "Skincare", link: { type: "category", value: "Skincare" } },
    {
      id: "nav-body",
      label: "Body",
      link: { type: "none" },
      children: [
        { id: "nav-mist", label: "Body Mist", link: { type: "category", value: "Body Mist" } },
        { id: "nav-bodycare", label: "Body Care", link: { type: "category", value: "Body Care" } },
      ],
    },
    { id: "nav-perfumes", label: "Perfumes", link: { type: "category", value: "Perfumes" } },
    { id: "nav-boxes", label: "Beauty Boxes", link: { type: "category", value: "Sets" } },
  ],
  mobileCategoryPills: true,
  pillActiveBg: "var(--glam-ink)",
  pillActiveColor: "#ffffff",
  pillBg: "rgba(255, 255, 255, 0.7)",
  pillColor: "var(--glam-ink)",
  drawer: {
    title: "Menu",
    showCategories: true,
    categoriesTitle: "Shop by category",
    allLabel: "All Products",
    links: [
      { id: "drawer-about", label: "About Us", link: { type: "page", value: "about" }, icon: "info" },
      { id: "drawer-shipping", label: "Shipping & Returns", link: { type: "page", value: "shipping" }, icon: "truck" },
      { id: "drawer-wa", label: "Contact via WhatsApp", link: { type: "whatsapp" }, icon: "whatsapp" },
    ],
  },
  simple: {
    backLabel: "Back to shop",
    bg: "var(--card)",
    color: "var(--muted-foreground)",
    showLogo: false,
    icon: "/icon.png",
  },
};

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

function flourishHeading(id: string, text: string, sidePadding = 16): Node {
  return {
    id,
    type: "heading",
    name: "Titre",
    props: { text, level: 2, decoration: "flourish", heart: true },
    style: {
      fontFamily: "theme:script",
      fontSize: 48,
      fontWeight: 400,
      color: "var(--glam-ink)",
      lineHeight: 1,
      textAlign: "center",
      margin: { bottom: 32 },
      padding: { left: sidePadding, right: sidePadding },
    },
    mobile: { fontSize: 34, margin: { bottom: 24 } },
  };
}

const CATEGORY_TILES: { category: string; label: string; src: string }[] = [
  { category: "Lips", label: "Lips", src: "/redesign/cat-lips.jpg" },
  { category: "Eyes", label: "Eyes", src: "/redesign/cat-eyes.jpg" },
  { category: "Face", label: "Face", src: "/redesign/cat-face.jpg" },
  { category: "Skincare", label: "Skincare", src: "/redesign/cat-skincare.jpg" },
  { category: "Perfumes", label: "Perfume", src: "/redesign/cat-perfume.jpg" },
];

// ---------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------

const HOME: PageDoc = {
  title: "Glam4Less",
  header: "main",
  footer: true,
  system: true,
  background: "var(--glam-section)",
  sections: [
    {
      id: "home-hero",
      type: "slider",
      name: "Bannière",
      props: { autoplay: 5, arrows: true, dots: true, ratio: "1145/446", mobileRatio: "", effect: "fade" },
      style: { background: { type: "color", color: "var(--glam-header)" } },
      children: [
        {
          id: "home-hero-1",
          type: "image",
          name: "Image de la bannière",
          props: { src: "/redesign/hero.jpg", alt: "Get your gloss up — shop now" },
          link: { type: "products" },
          style: { objectFit: "cover" },
        },
      ],
    },
    {
      id: "home-categories",
      type: "section",
      name: "Catégories",
      props: { contentWidth: 0 },
      style: { padding: { top: 48, bottom: 48 }, direction: "column", alignItems: "center" },
      mobile: { padding: { top: 32, bottom: 32 } },
      children: [
        flourishHeading("home-cat-title", "Shop by Category"),
        {
          id: "home-cat-grid",
          type: "container",
          name: "Grille des catégories",
          props: {},
          style: {
            columns: 3,
            gap: 24,
            width: "100%",
            maxWidth: "896px",
            padding: { left: 24, right: 24 },
          },
          mobile: { columns: 2, gap: 12, padding: { left: 16, right: 16 } },
          children: CATEGORY_TILES.map((tile) => ({
            id: `home-cat-${tile.category.toLowerCase().replace(/\s+/g, "-")}`,
            type: "image" as const,
            name: tile.label,
            props: { src: tile.src, alt: tile.label },
            link: { type: "category" as const, value: tile.category },
            style: { aspectRatio: "1/1", objectFit: "cover" as const, shadow: "md" as const },
            anim: { hover: "lift-zoom" as const },
          })),
        },
      ],
    },
    {
      id: "home-catalog",
      type: "products",
      name: "Catalogue des produits",
      locked: true,
      props: { source: "catalog", category: "", limit: 0, showCount: true, columnsDesktop: 4, columnsMobile: 2, gap: 12 },
      style: { padding: { top: 32, left: 40, right: 40 } },
      mobile: { padding: { top: 16, left: 16, right: 16 } },
      children: [flourishHeading("home-catalog-title", "Shop All", 0)],
    },
  ],
};

// ---------------------------------------------------------------------------
// About
// ---------------------------------------------------------------------------

function highlightCard(id: string, icon: string, title: string, text: string): Node {
  return {
    id,
    type: "container",
    name: title,
    props: {},
    style: {
      background: { type: "color", color: "var(--secondary)" },
      radius: 16,
      padding: { top: 16, right: 16, bottom: 16, left: 16 },
      direction: "column",
    },
    children: [
      {
        id: `${id}-icon`,
        type: "icon",
        props: { icon, size: 17, strokeWidth: 2 },
        style: {
          color: "var(--primary)",
          width: "36px",
          height: "36px",
          radius: 999,
          background: { type: "color", color: "var(--primary)/10" },
          margin: { bottom: 12 },
          align: "start",
        },
      },
      {
        id: `${id}-title`,
        type: "heading",
        props: { text: title, level: 2 },
        style: { fontFamily: "theme:sans", fontSize: 14, fontWeight: 600, lineHeight: 1.43, color: "var(--foreground)", margin: { bottom: 4 } },
      },
      {
        id: `${id}-text`,
        type: "text",
        props: { text },
        style: { fontSize: 14, lineHeight: 1.43, color: "var(--muted-foreground)" },
      },
    ],
  };
}

function brandRow(id: string, size: number, fontSize: number, margin: number): Node {
  return {
    id,
    type: "container",
    name: "Logo + nom",
    props: {},
    style: { direction: "row", alignItems: "center", gap: 8, margin: { bottom: margin } },
    children: [
      {
        id: `${id}-icon`,
        type: "image",
        props: { src: "/icon.png", alt: "Glam4Less" },
        style: { width: `${size}px`, height: `${size}px`, radius: 999, objectFit: "cover" },
      },
      {
        id: `${id}-name`,
        type: "text",
        props: { text: "Glam4Less" },
        style: {
          fontFamily: "theme:display",
          fontSize,
          fontWeight: 700,
          lineHeight: 1.4,
          letterSpacing: 0.5,
          color: "var(--primary)",
        },
      },
    ],
  };
}

const ABOUT: PageDoc = {
  title: "About Us — Glam4Less",
  description: "The story behind Glam4Less.",
  header: "simple",
  footer: true,
  system: true,
  sections: [
    {
      id: "about-main",
      type: "section",
      name: "À propos",
      props: { contentWidth: 672 },
      style: { padding: { top: 64, bottom: 64, left: 40, right: 40 }, direction: "column" },
      mobile: { padding: { top: 40, bottom: 40, left: 16, right: 16 } },
      children: [
        {
          id: "about-hero",
          type: "image",
          name: "Photo",
          props: { src: "/about-hero-3.jpg", alt: "Glam4Less products" },
          style: { width: "100%", radius: 16, margin: { bottom: 32 }, background: { type: "color", color: "var(--secondary)" } },
        },
        brandRow("about-brand", 32, 20, 24),
        {
          id: "about-title",
          type: "heading",
          name: "Titre",
          props: { text: "Look Glam.\nSpend Less.", level: 1 },
          style: {
            fontFamily: "theme:display",
            fontSize: 36,
            fontWeight: 700,
            lineHeight: 1.25,
            color: "var(--foreground)",
            margin: { bottom: 12 },
          },
          mobile: { fontSize: 30 },
        },
        {
          id: "about-intro",
          type: "text",
          name: "Introduction",
          props: { text: "Your favorite makeup, at unbeatable prices. That's it — that's the whole idea. ✨" },
          style: { color: "var(--muted-foreground)", margin: { bottom: 40 } },
        },
        {
          id: "about-highlights",
          type: "container",
          name: "Points forts",
          props: {},
          style: { columns: 3, gap: 20 },
          mobile: { columns: 1 },
          children: [
            highlightCard("about-h1", "tag", "Real Brands, Real Prices", "Rhode, Fenty, e.l.f., Rare Beauty, Maybelline and more — no markup madness."),
            highlightCard("about-h2", "zap", "Fast, Easy Checkout", "Order in seconds. Pay cash on delivery, no account needed."),
            highlightCard("about-h3", "message-circle", "Real People, Real Talk", "Message us on WhatsApp and get a real reply — not a bot."),
          ],
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Shipping
// ---------------------------------------------------------------------------

function policyBlock(id: string, icon: string, title: string, paragraphs: (string | { t: string; b?: boolean }[])[], last = false): Node {
  return {
    id,
    type: "container",
    name: title,
    props: {},
    style: { direction: "column", margin: { bottom: last ? 0 : 32 } },
    children: [
      {
        id: `${id}-head`,
        type: "container",
        name: "Titre",
        props: {},
        style: { direction: "row", alignItems: "center", gap: 8, margin: { bottom: 12 } },
        children: [
          {
            id: `${id}-icon`,
            type: "icon",
            props: { icon, size: 16, strokeWidth: 2 },
            style: {
              color: "var(--primary)",
              width: "32px",
              height: "32px",
              radius: 999,
              background: { type: "color", color: "var(--primary)/10" },
            },
          },
          {
            id: `${id}-title`,
            type: "heading",
            props: { text: title, level: 2 },
            style: { fontFamily: "theme:sans", fontSize: 16, fontWeight: 600, lineHeight: 1.5, color: "var(--foreground)" },
          },
        ],
      },
      {
        id: `${id}-box`,
        type: "container",
        name: "Encadré",
        props: {},
        style: {
          background: { type: "color", color: "var(--secondary)" },
          radius: 16,
          padding: { top: 16, right: 16, bottom: 16, left: 16 },
          direction: "column",
          gap: 8,
        },
        children: paragraphs.map((p, i) => ({
          id: `${id}-p${i + 1}`,
          type: "text" as const,
          props: { text: p },
          style: { fontSize: 14, lineHeight: 1.43, color: "var(--foreground)" },
        })),
      },
    ],
  };
}

const SHIPPING: PageDoc = {
  title: "Shipping & Returns — Glam4Less",
  description: "Delivery charges, timelines, payment methods, and return policy.",
  header: "simple",
  footer: true,
  system: true,
  sections: [
    {
      id: "shipping-main",
      type: "section",
      name: "Livraison & retours",
      props: { contentWidth: 672 },
      style: { padding: { top: 64, bottom: 64, left: 40, right: 40 }, direction: "column" },
      mobile: { padding: { top: 40, bottom: 40, left: 16, right: 16 } },
      children: [
        {
          id: "shipping-title",
          type: "heading",
          name: "Titre",
          props: { text: "Shipping & Returns", level: 1 },
          style: { fontFamily: "theme:display", fontSize: 36, fontWeight: 700, lineHeight: 1.25, color: "var(--foreground)", margin: { bottom: 8 } },
          mobile: { fontSize: 30 },
        },
        {
          id: "shipping-intro",
          type: "text",
          name: "Introduction",
          props: { text: "We're committed to getting your order to you accurately and on time." },
          style: { color: "var(--muted-foreground)", margin: { bottom: 40 } },
        },
        policyBlock("shipping-delivery", "truck", "Delivery Charges & Timelines", [
          [
            { t: "✓ We deliver to most areas in Lebanon starting at " },
            { t: "{fee}", b: true },
            { t: " — the rate may be higher for locations far from Beirut (we'll confirm the exact fee with you via WhatsApp before shipping)" },
          ],
          "✓ Some areas may currently be unreachable depending on the security situation — we'll let you know if that's the case for your address",
          [{ t: "✓ Estimated delivery time: " }, { t: "2–4 business days", b: true }],
          [{ t: "✓ Free delivery on all orders over " }, { t: "{threshold}", b: true }],
        ]),
        policyBlock("shipping-payment", "banknote", "Payment Methods", [
          [
            { t: "Cash on Delivery (COD)", b: true },
            { t: " — available on every order. Pay in cash when your package arrives, no online payment needed." },
          ],
        ]),
        policyBlock("shipping-returns", "rotate-ccw", "Returns & Exchanges", [
          "For hygiene reasons, opened or used beauty products cannot be returned or exchanged.",
          [
            { t: "If your order arrives damaged, incorrect, or faulty, message us on WhatsApp within " },
            { t: "24 hours", b: true },
            { t: " of delivery with your order details and a photo — we'll sort out a replacement or refund." },
          ],
        ]),
        {
          id: "shipping-help",
          type: "container",
          name: "Besoin d'aide ?",
          props: {},
          style: { direction: "column", alignItems: "start" },
          children: [
            {
              id: "shipping-help-head",
              type: "container",
              name: "Titre",
              props: {},
              style: { direction: "row", alignItems: "center", gap: 8, margin: { bottom: 12 } },
              children: [
                {
                  id: "shipping-help-icon",
                  type: "icon",
                  props: { icon: "message-circle", size: 16, strokeWidth: 2 },
                  style: {
                    color: "var(--primary)",
                    width: "32px",
                    height: "32px",
                    radius: 999,
                    background: { type: "color", color: "var(--primary)/10" },
                  },
                },
                {
                  id: "shipping-help-title",
                  type: "heading",
                  props: { text: "Need Help?", level: 2 },
                  style: { fontFamily: "theme:sans", fontSize: 16, fontWeight: 600, lineHeight: 1.5, color: "var(--foreground)" },
                },
              ],
            },
            {
              id: "shipping-help-button",
              type: "button",
              name: "Bouton WhatsApp",
              props: { label: "Message us on WhatsApp", icon: "whatsapp", iconPosition: "left", iconSize: 16, variant: "solid", hoverBg: "#20bc5a" },
              link: { type: "whatsapp" },
              style: {
                background: { type: "color", color: "#25D366" },
                color: "#ffffff",
                fontSize: 14,
                lineHeight: 1.43,
                fontWeight: 600,
                radius: 999,
                padding: { top: 12, bottom: 12, left: 20, right: 20 },
              },
            },
          ],
        },
        {
          id: "shipping-note",
          type: "text",
          name: "Note",
          props: { text: "(This is a starting draft — review and adjust these terms to match your actual policies.)" },
          style: { fontSize: 12, lineHeight: 1.33, italic: true, color: "var(--muted-foreground)", margin: { top: 40 } },
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------

function footerLabel(id: string, text: string): Node {
  return {
    id,
    type: "text",
    props: { text },
    style: {
      fontSize: 12,
      lineHeight: 1.33,
      fontWeight: 600,
      color: "var(--muted-foreground)",
      transform: "uppercase",
      letterSpacing: 0.3,
      margin: { bottom: 4 },
    },
  };
}

function footerLink(id: string, label: string, link: Node["link"], icon?: string): Node {
  return {
    id,
    type: "button",
    props: { label, variant: "link", icon: icon ?? "", iconPosition: "left", iconSize: 16, hoverColor: "var(--primary)" },
    link,
    style: { fontSize: 14, lineHeight: 1.43, color: "var(--foreground)", gap: 8 },
  };
}

const FOOTER: Node[] = [
  {
    id: "footer-main",
    type: "section",
    name: "Pied de page",
    props: { contentWidth: 896 },
    style: {
      borderWidth: 1,
      borderSides: "top",
      borderColor: "var(--border)",
      margin: { top: 40 },
      padding: { top: 32, bottom: 32, left: 40, right: 40 },
      direction: "column",
    },
    mobile: { padding: { left: 16, right: 16 } },
    children: [
      {
        id: "footer-cols",
        type: "container",
        name: "Colonnes",
        props: {},
        style: { direction: "row", justify: "center", alignItems: "start", gap: 80, textAlign: "left" },
        mobile: { direction: "column", alignItems: "center", gap: 40, textAlign: "center" },
        children: [
          {
            id: "footer-col-brand",
            type: "container",
            name: "Marque",
            props: {},
            style: { direction: "column", alignItems: "start" },
            mobile: { alignItems: "center" },
            children: [
              brandRow("footer-brand", 28, 18, 8),
              {
                id: "footer-tagline",
                type: "text",
                name: "Slogan",
                props: { text: "Feel Beautiful, Pay Less. Quality beauty essentials at prices that make sense." },
                style: { fontSize: 14, lineHeight: 1.43, color: "var(--muted-foreground)", maxWidth: "320px" },
              },
            ],
          },
          {
            id: "footer-col-about",
            type: "container",
            name: "Liens",
            props: {},
            style: { direction: "column", alignItems: "start", gap: 8 },
            mobile: { alignItems: "center" },
            children: [
              footerLabel("footer-about-label", "About"),
              footerLink("footer-about-link", "About Us", { type: "page", value: "about" }),
              footerLink("footer-shipping-link", "Shipping & Returns", { type: "page", value: "shipping" }),
            ],
          },
          {
            id: "footer-col-contact",
            type: "container",
            name: "Contact",
            props: {},
            style: { direction: "column", alignItems: "start", gap: 8 },
            mobile: { alignItems: "center" },
            children: [
              footerLabel("footer-contact-label", "Get in touch"),
              footerLink("footer-wa", "Order via WhatsApp", { type: "whatsapp" }, "whatsapp"),
              footerLink(
                "footer-community",
                "Join our WhatsApp community",
                { type: "url", value: "https://chat.whatsapp.com/DXT76PWDbKLExLyosyLAiz", newTab: true },
                "users"
              ),
              footerLink("footer-instagram", "@glam4less.lb", { type: "instagram" }, "instagram"),
            ],
          },
        ],
      },
      {
        id: "footer-copyright",
        type: "text",
        name: "Copyright",
        props: { text: "© {year} Glam4Less. All rights reserved." },
        style: { fontSize: 12, lineHeight: 1.33, color: "var(--muted-foreground)", textAlign: "center", margin: { top: 32 } },
      },
    ],
  },
];

export const CONTENT_VERSION = 1;

export function defaultContent(): SiteContent {
  return structuredClone({
    version: CONTENT_VERSION,
    theme: DEFAULT_THEME,
    header: DEFAULT_HEADER,
    footer: FOOTER,
    pages: { home: HOME, about: ABOUT, shipping: SHIPPING },
    texts: DEFAULT_TEXTS,
    settings: DEFAULT_SETTINGS,
  });
}

/** Pages the site ships with (cannot be deleted, keep their URL). */
export const SYSTEM_PAGES = ["home", "about", "shipping"];

/** Slugs a custom page may not use (existing routes). */
export const RESERVED_SLUGS = [
  "home",
  "about",
  "shipping",
  "admin",
  "login",
  "product",
  "order",
  "api",
  "p",
  "_next",
  "robots.txt",
  "sitemap.xml",
  "icon.png",
  "favicon.ico",
];
