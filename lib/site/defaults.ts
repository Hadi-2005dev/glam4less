// The site exactly as it was hand-coded before the editor existed. Used until
// something is published, and as the fallback for any missing piece.
import type { HeaderConfig, NavChild, Node, PageDoc, Run, Settings, SiteContent, Theme } from "./types";
import { DEFAULT_TEXTS } from "./texts";

/** Colors of the first version of the site (pink header, kept as a palette in the editor). */
export const LEGACY_THEME_COLORS: Theme["colors"] = {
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
};

// "Boutique" look: white header with the GLAM4LESS wordmark, pink banner and
// footer, black square buttons, Jost for the text.
export const DEFAULT_THEME: Theme = {
  colors: {
    background: "#fffafb",
    foreground: "#141414",
    card: "#ffffff",
    cardForeground: "#141414",
    primary: "#141414",
    primaryForeground: "#ffffff",
    secondary: "#fdedf1",
    secondaryForeground: "#141414",
    muted: "#f8eef1",
    mutedForeground: "#76646b",
    accent: "#f7c4d4",
    accentForeground: "#141414",
    border: "rgba(176, 112, 134, 0.2)",
    destructive: "#d4183d",
    glamTopbar: "#fbc6d8",
    glamHeader: "#fffafb",
    glamSection: "#fac5d6",
    glamInk: "#141414",
    glamAccent: "#f2559a",
    glamLine: "#d6cdd0",
  },
  fonts: { display: "Playfair Display", sans: "Jost", script: "Great Vibes" },
  radius: 14,
  baseFontSize: 16,
  buttonRadius: 0,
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
  deliveryZones: [
    { name: "Mount Lebanon", fee: null },
    { name: "North Lebanon", fee: null },
    { name: "South Lebanon", fee: null },
    { name: "Bekaa", fee: null },
  ],
  currency: "$",
  intro: {
    enabled: false,
    style: "doors",
    image: "/intro/pink-friday.jpg",
    ribbonColor: "pink",
    topText: "SHOP NOW",
    ribbon1: ["PINK FRIDAY", "50% OFF EVERYTHING"],
    ribbon2: ["AUTHENTIC PRODUCTS", "50% OFF EVERYTHING"],
    hint: "Tap to open ♡",
    sound: true,
    soundUrl: "",
    autoOpen: 4,
  },
  categories: ["Lips", "Eyes", "Face", "Skincare", "Sets", "Body Mist", "Perfumes", "Body Care"],
  seoTitle: "Glam4Less",
  seoDescription: "Feel Beautiful, Pay Less.",
  productCard: {
    radius: 0,
    showRating: false,
    showCategory: false,
    showBadges: true,
    showAddButton: true,
    imageRatio: "1/1",
    imageFit: "contain",
    bg: "transparent",
    titleColor: "var(--foreground)",
    priceColor: "var(--foreground)",
    buttonBg: "#141414",
    buttonColor: "#ffffff",
    shadow: "none",
    hover: "zoom",
    layout: "boutique",
    align: "center",
    border: false,
    imageBg: "#ffffff",
    // product names: bold geometric sans serif
    titleFont: "Jost",
    titleWeight: 700,
    titleSize: 15,
    titleUppercase: false,
    priceSize: 17,
    buttonRadius: 0,
  },
};

/** The shop name as a wordmark: GLAM4LESS with a tall pink 4. */
export const WORDMARK: Run[] = [{ t: "GLAM" }, { t: "4", c: "var(--glam-accent)", z: 1.32 }, { t: "LESS" }];

const SHOP_MENU: NavChild[] = [
  { id: "nav-shop-all", label: "All Products", link: { type: "products" } },
  { id: "nav-shop-lips", label: "Lips", link: { type: "category", value: "Lips" } },
  { id: "nav-shop-eyes", label: "Eyes", link: { type: "category", value: "Eyes" } },
  { id: "nav-shop-face", label: "Face", link: { type: "category", value: "Face" } },
  { id: "nav-shop-skincare", label: "Skin Care", link: { type: "category", value: "Skincare" } },
  { id: "nav-shop-perfumes", label: "Perfume", link: { type: "category", value: "Perfumes" } },
  { id: "nav-shop-mist", label: "Body Mist", link: { type: "category", value: "Body Mist" } },
  { id: "nav-shop-bodycare", label: "Body Care", link: { type: "category", value: "Body Care" } },
  { id: "nav-shop-boxes", label: "Beauty Boxes", link: { type: "category", value: "Sets" } },
];

export const DEFAULT_HEADER: HeaderConfig = {
  topbar: {
    show: true,
    text: "Free delivery on orders over {threshold}",
    bg: "var(--glam-topbar)",
    color: "var(--glam-ink)",
    fontSize: 14,
    mobileFontSize: 12,
    showHeart: true,
    link: { type: "none" },
    marquee: false,
    more: [],
  },
  logo: {
    mode: "text",
    src: "/redesign/logo.png",
    alt: "Glam4Less Lebanon",
    height: 96,
    mobileHeight: 44,
    text: WORDMARK,
    font: "Gilda Display",
    size: 50,
    mobileSize: 29,
    weight: 400,
    letterSpacing: 0,
    color: "var(--glam-ink)",
  },
  bg: "var(--glam-header)",
  navBg: "var(--glam-header)",
  color: "var(--glam-ink)",
  activeColor: "var(--glam-ink)",
  iconColor: "var(--glam-ink)",
  badgeBg: "var(--glam-ink)",
  badgeColor: "#ffffff",
  height: 76,
  mobileHeight: 60,
  navFontSize: 18,
  navFontFamily: "theme:sans",
  navGap: 34,
  sticky: true,
  showSearch: true,
  showAccount: true,
  accountLink: { type: "url", value: "/order" },
  shadow: false,
  nav: [
    { id: "nav-shop", label: "Shop", link: { type: "products" }, children: SHOP_MENU },
    { id: "nav-lips", label: "Lips", link: { type: "category", value: "Lips" } },
    { id: "nav-eyes", label: "Eyes", link: { type: "category", value: "Eyes" } },
    { id: "nav-face", label: "Face", link: { type: "category", value: "Face" } },
    { id: "nav-perfumes", label: "Perfume", link: { type: "category", value: "Perfumes" } },
    { id: "nav-skincare", label: "Skin Care", link: { type: "category", value: "Skincare" } },
  ],
  mobileCategoryPills: true,
  mobileBar: true,
  pillActiveBg: "var(--glam-ink)",
  pillActiveColor: "#ffffff",
  pillBg: "#fde3ea",
  pillColor: "var(--glam-ink)",
  drawer: {
    title: "Menu",
    showCategories: true,
    categoriesTitle: "Shop by category",
    allLabel: "All Products",
    links: [
      { id: "drawer-orders", label: "My Orders", link: { type: "url", value: "/order" }, icon: "package" },
      { id: "drawer-about", label: "About Us", link: { type: "page", value: "about" }, icon: "info" },
      { id: "drawer-faq", label: "FAQ", link: { type: "page", value: "faq" }, icon: "message-circle" },
      { id: "drawer-shipping", label: "Shipping & Returns", link: { type: "page", value: "shipping" }, icon: "truck" },
      { id: "drawer-wa", label: "Contact via WhatsApp", link: { type: "whatsapp" }, icon: "whatsapp" },
    ],
  },
  simple: {
    backLabel: "Back to shop",
    bg: "#fff8f9",
    color: "var(--foreground)",
    showLogo: true,
    brandColor: "#bb4b71",
    showIcons: true,
    icon: "/icon.png",
  },
};

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

const INK = "var(--glam-ink)";
const ROSE = "#cf7a93"; // dusty rose of the About page
const CARD_BG = "#fdecf0";
const CARD_BORDER = "#f5d3dc";
const ICON_BG = "#fcd5e0";
const ICON_COLOR = "#b5657f";

/** Letter-spaced uppercase title followed by a thin line ("BEST SELLERS ————"). */
function lineTitle(id: string, text: string, grow = false): Node {
  return {
    id,
    type: "heading",
    name: "Titre",
    props: { text, level: 2, decoration: "line" },
    style: {
      fontFamily: "theme:sans",
      fontSize: 27,
      fontWeight: 400,
      letterSpacing: 7,
      transform: "uppercase",
      lineHeight: 1.2,
      color: INK,
      ...(grow ? { grow: true } : {}),
    },
    mobile: { fontSize: 18, letterSpacing: 4 },
  };
}

function withStyle(node: Node, style: Node["style"], mobile?: Node["mobile"]): Node {
  return { ...node, style: { ...node.style, ...style }, mobile: mobile ? { ...node.mobile, ...mobile } : node.mobile };
}

function arrowLink(id: string, label: string, link: Node["link"], name: string): Node {
  return {
    id,
    type: "button",
    name,
    props: { label, variant: "link", icon: "arrow-right", iconPosition: "right", iconSize: 16, hoverColor: "var(--glam-accent)" },
    link,
    style: { fontSize: 14, fontWeight: 500, letterSpacing: 1.5, transform: "uppercase", color: INK, whiteSpace: "nowrap", gap: 6 },
    mobile: { fontSize: 12, letterSpacing: 1 },
  };
}

/** Title with its line, and a "See all" link on the right */
function rowHead(id: string, title: string, href?: string): Node {
  return {
    id: `${id}-head`,
    type: "container",
    name: "Titre + lien",
    props: {},
    style: { direction: "row", alignItems: "center", gap: 28, margin: { bottom: 28 } },
    mobile: { gap: 12, margin: { bottom: 18, right: 14 } },
    children: [
      lineTitle(`${id}-title`, title, true),
      ...(href ? [arrowLink(`${id}-all`, "See all", { type: "url", value: href }, "Lien « See all »")] : []),
    ],
  };
}

/** Products of one kind, sliding sideways. The right edge is left open on phones. */
function productRow(id: string, name: string, title: string, href: string, props: Record<string, unknown>): Node {
  return {
    id,
    type: "products",
    name,
    props: { layout: "row", category: "", limit: 12, showCount: false, columnsDesktop: 4, columnsMobile: 2, gap: 24, ...props },
    style: { maxWidth: "1280px", align: "center", width: "100%", padding: { top: 32, bottom: 16, left: 30, right: 30 } },
    mobile: { padding: { top: 24, bottom: 8, left: 14, right: 0 } },
    children: [rowHead(id, title, href)],
  };
}

/** Between the best sellers and the whole catalog. */
export function homeRows(): Node[] {
  return [
    productRow("home-new", "Nouveautés", "New in", "/?category=All&only=new", { source: "new" }),
    {
      id: "home-brands",
      type: "brands",
      name: "Marques",
      props: { limit: 8, showCount: true },
      style: { maxWidth: "1280px", align: "center", width: "100%", padding: { top: 32, bottom: 16, left: 30, right: 30 } },
      mobile: { padding: { top: 24, bottom: 8, left: 14, right: 14 } },
      children: [withStyle(lineTitle("home-brands-title", "Shop by brand"), { margin: { bottom: 28 } }, { margin: { bottom: 18 } })],
    },
    productRow("home-sale", "Promotions", "On sale", "/?category=All&only=sale", { source: "sale" }),
    productRow("home-under", "Petits prix", "Under $10", "/?category=All&price=0-10", { source: "under", maxPrice: 10 }),
  ];
}

const CATEGORY_TILES: { category: string; label: string; src: string }[] = [
  { category: "Lips", label: "Lips", src: "/style/cat-lips.jpg" },
  { category: "Eyes", label: "Eyes", src: "/style/cat-eyes.jpg" },
  { category: "Face", label: "Face", src: "/style/cat-face.jpg" },
  { category: "Perfumes", label: "Perfume", src: "/style/cat-perfume.jpg" },
  { category: "Skincare", label: "Skin Care", src: "/style/cat-skincare.jpg" },
];

/** Photo on top, name in a light pink strip below; the whole tile opens the category. */
function categoryTile(tile: { category: string; label: string; src: string }): Node {
  const id = `home-cat-${tile.category.toLowerCase().replace(/\s+/g, "-")}`;
  return {
    id,
    type: "container",
    name: tile.label,
    props: {},
    link: { type: "category", value: tile.category },
    style: { direction: "column", background: { type: "color", color: "#fae1e7" } },
    mobile: { width: "calc(33.333% - 6px)" },
    anim: { hover: "zoom" },
    children: [
      {
        id: `${id}-img`,
        type: "image",
        name: "Photo",
        props: { src: tile.src, alt: tile.label },
        style: { width: "100%", aspectRatio: "5/3", objectFit: "cover" },
      },
      {
        id: `${id}-label`,
        type: "text",
        name: "Nom",
        props: { text: tile.label },
        style: {
          fontFamily: "theme:sans",
          fontSize: 15,
          fontWeight: 500,
          letterSpacing: 3.5,
          transform: "uppercase",
          textAlign: "center",
          lineHeight: 1.2,
          color: INK,
          whiteSpace: "nowrap",
          padding: { top: 11, bottom: 11 },
        },
        mobile: { fontSize: 10, letterSpacing: 1.5, padding: { top: 7, bottom: 7 } },
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------

const HOME: PageDoc = {
  title: "Glam4Less",
  header: "main",
  footer: true,
  system: true,
  sections: [
    {
      id: "home-hero",
      type: "section",
      name: "Bannière",
      props: { contentWidth: 1280 },
      style: {
        background: { type: "image", image: "/style/hero-satin.jpg", size: "cover", position: "center", color: "#f1b9c7" },
        direction: "row",
        alignItems: "stretch",
      },
      mobile: { direction: "column", alignItems: "center" },
      children: [
        {
          id: "home-hero-text",
          type: "container",
          name: "Texte de la bannière",
          props: {},
          style: {
            width: "47%",
            direction: "column",
            alignItems: "center",
            justify: "center",
            textAlign: "center",
            padding: { top: 48, bottom: 48, left: 36, right: 12 },
          },
          mobile: { width: "100%", padding: { top: 34, bottom: 6, left: 16, right: 16 } },
          children: [
            {
              id: "home-hero-title",
              type: "heading",
              name: "Grand titre",
              props: { text: WORDMARK, level: 1 },
              style: { fontFamily: "Gilda Display", fontSize: 84, fontWeight: 400, lineHeight: 1.1, color: INK, whiteSpace: "nowrap", margin: { bottom: 16 } },
              mobile: { fontSize: 50, margin: { bottom: 10 } },
              anim: { entrance: "fade-up", duration: 900 },
            },
            {
              id: "home-hero-tagline",
              type: "text",
              name: "Slogan",
              props: { text: "Get your gloss up ♡" },
              style: { fontSize: 24, fontWeight: 400, letterSpacing: 8, transform: "uppercase", color: INK, whiteSpace: "nowrap", margin: { bottom: 34 } },
              mobile: { fontSize: 14, letterSpacing: 4.5, margin: { bottom: 22 } },
              anim: { entrance: "fade-up", duration: 900, delay: 120 },
            },
            {
              id: "home-hero-button",
              type: "button",
              name: "Bouton",
              props: { label: "Shop now", icon: "arrow-right", iconPosition: "right", iconSize: 18, variant: "solid", hoverBg: "#333333" },
              link: { type: "products" },
              style: {
                background: { type: "color", color: "#141414" },
                color: "#ffffff",
                fontSize: 17,
                fontWeight: 500,
                letterSpacing: 1.5,
                transform: "uppercase",
                radius: 0,
                padding: { top: 13, bottom: 13, left: 42, right: 42 },
              },
              mobile: { fontSize: 14, padding: { top: 12, bottom: 12, left: 30, right: 30 } },
              anim: { entrance: "fade-up", duration: 900, delay: 240 },
            },
          ],
        },
        {
          id: "home-hero-image",
          type: "image",
          name: "Photo de la bannière",
          props: { src: "/style/hero-collage.webp", mobileSrc: "/style/hero-collage-m.webp", alt: "Glam4Less — your favourite beauty brands" },
          link: { type: "products" },
          style: { width: "53%", aspectRatio: "626/462", objectFit: "cover", objectPosition: "left center" },
          mobile: { width: "100%" },
        },
      ],
    },
    {
      id: "home-categories",
      type: "section",
      name: "Catégories",
      props: { contentWidth: 1280 },
      style: { padding: { top: 24, bottom: 8, left: 30, right: 30 }, direction: "column" },
      mobile: { padding: { top: 18, bottom: 4, left: 14, right: 14 } },
      children: [
        {
          id: "home-cat-grid",
          type: "container",
          name: "Grille des catégories",
          props: {},
          style: { columns: 5, gap: 10, width: "100%" },
          mobile: { columns: 0, direction: "row", wrap: true, justify: "center", gap: 8 },
          children: CATEGORY_TILES.map(categoryTile),
        },
      ],
    },
    {
      id: "home-bestsellers",
      type: "products",
      name: "Best-sellers",
      props: { source: "bestsellers", category: "", limit: 4, fill: true, showCount: false, columnsDesktop: 4, columnsMobile: 2, gap: 24 },
      style: { maxWidth: "1280px", align: "center", width: "100%", padding: { top: 40, bottom: 16, left: 30, right: 30 } },
      mobile: { padding: { top: 28, bottom: 8, left: 14, right: 14 } },
      children: [
        {
          id: "home-bs-head",
          type: "container",
          name: "Titre + lien",
          props: {},
          style: { direction: "row", alignItems: "center", gap: 28, margin: { bottom: 28 } },
          mobile: { gap: 12, margin: { bottom: 18 } },
          children: [lineTitle("home-bs-title", "Best Sellers", true), arrowLink("home-bs-all", "Shop all", { type: "products" }, "Lien « Shop all »")],
        },
      ],
    },
    ...homeRows(),
    {
      id: "home-catalog",
      type: "products",
      name: "Catalogue des produits",
      locked: true,
      props: { source: "catalog", category: "", limit: 0, showCount: true, columnsDesktop: 4, columnsMobile: 2, gap: 24 },
      style: { maxWidth: "1280px", align: "center", width: "100%", padding: { top: 32, left: 30, right: 30 } },
      mobile: { padding: { top: 20, left: 14, right: 14 } },
      children: [withStyle(lineTitle("home-catalog-title", "Shop All"), { margin: { bottom: 14 } })],
    },
  ],
};

// ---------------------------------------------------------------------------
// About
// ---------------------------------------------------------------------------

function infoCard(id: string, title: string, text: string, icon?: string): Node {
  const children: Node[] = [];
  if (icon) {
    children.push({
      id: `${id}-icon`,
      type: "icon",
      props: { icon, size: 17, strokeWidth: 1.8 },
      style: {
        color: ICON_COLOR,
        width: "36px",
        height: "36px",
        radius: 999,
        background: { type: "color", color: ICON_BG },
        margin: { bottom: 12 },
        align: "start",
      },
    });
  }
  children.push(
    {
      id: `${id}-title`,
      type: "heading",
      props: { text: title, level: 3 },
      style: { fontFamily: "theme:sans", fontSize: 17, fontWeight: 600, lineHeight: 1.3, color: "#141414", margin: { bottom: 6 } },
      mobile: { fontSize: 15 },
    },
    {
      id: `${id}-text`,
      type: "text",
      props: { text },
      style: { fontSize: 15, lineHeight: 1.45, color: "#2b2b2b" },
      mobile: { fontSize: 13 },
    }
  );
  return {
    id,
    type: "container",
    name: title,
    props: {},
    style: {
      direction: "column",
      background: { type: "color", color: CARD_BG },
      borderWidth: 1,
      borderColor: CARD_BORDER,
      radius: 16,
      padding: { top: 18, right: 18, bottom: 18, left: 18 },
      shadow: "sm",
    },
    mobile: { padding: { top: 14, right: 14, bottom: 14, left: 14 } },
    children,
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
          color: "#bb4b71",
        },
      },
    ],
  };
}

function textLink(id: string, label: string, link: Node["link"]): Node {
  return {
    id,
    type: "button",
    props: { label, variant: "link", hoverColor: "var(--glam-accent)" },
    link,
    style: { fontSize: 14, lineHeight: 1.43, color: INK },
  };
}

const ABOUT: PageDoc = {
  title: "About Us — Glam4Less",
  description: "The story behind Glam4Less.",
  header: "simple",
  footer: false,
  system: true,
  background: "#fef4f5",
  sections: [
    {
      id: "about-main",
      type: "section",
      name: "À propos",
      props: { contentWidth: 720 },
      style: { padding: { top: 44, bottom: 48, left: 24, right: 24 }, direction: "column", alignItems: "center" },
      mobile: { padding: { top: 30, bottom: 32, left: 16, right: 16 } },
      children: [
        {
          id: "about-title",
          type: "heading",
          name: "Titre",
          props: {
            level: 1,
            text: [
              { t: "A", f: "theme:script", z: 1.6, c: ROSE },
              { t: "BOUT ", c: ROSE },
              { t: "U", f: "theme:script", z: 1.6, c: "#3d3a3b" },
              { t: "S", c: ROSE },
            ],
          },
          style: { fontFamily: "theme:display", fontSize: 64, fontWeight: 400, letterSpacing: 2, lineHeight: 1.15, textAlign: "center", color: ROSE, margin: { bottom: 14 } },
          mobile: { fontSize: 46 },
          anim: { entrance: "fade-up", duration: 900 },
        },
        {
          id: "about-tagline",
          type: "heading",
          name: "Accroche",
          props: { text: "Look Glam, Spend Less.", level: 2 },
          style: { fontFamily: "theme:display", fontSize: 34, fontWeight: 400, lineHeight: 1.2, textAlign: "center", color: "#1c1c1c", margin: { bottom: 10 } },
          mobile: { fontSize: 27 },
        },
        {
          id: "about-intro",
          type: "text",
          name: "Introduction",
          props: { text: "Your Favorite Makeup at Unbeatable Prices.\nThat's it — that's the whole idea." },
          style: { fontSize: 17, lineHeight: 1.45, textAlign: "center", color: "#2b2b2b", margin: { bottom: 22 } },
          mobile: { fontSize: 15 },
        },
        {
          id: "about-collage",
          type: "image",
          name: "Photo (poupée et télés)",
          props: { src: "/style/about-collage.webp", alt: "Glam4Less — authentic brands at real prices" },
          style: { width: "100%", aspectRatio: "720/614", objectFit: "contain" },
        },
        // overlaps the bottom of the photo, like in the design
        withStyle(
          infoCard("about-h1", "Real Brands, Real Prices", "Rhode, Fenty, e.l.f., Rare Beauty, Maybelline & more — no markup madness."),
          { width: "50%", align: "start", zIndex: 1, margin: { top: -118 } },
          { width: "52%", margin: { top: -62 }, padding: { top: 12, right: 12, bottom: 12, left: 12 } }
        ),
        {
          id: "about-highlights",
          type: "container",
          name: "Points forts",
          props: {},
          style: { columns: 2, gap: 16, width: "100%", margin: { top: 16 } },
          mobile: { gap: 10, margin: { top: 12 } },
          children: [
            infoCard("about-h2", "Fast, Easy Checkout", "Order in seconds. Pay cash on delivery, no account needed.", "zap"),
            infoCard("about-h3", "Real People, Real Talk", "Message us on WhatsApp and get a real reply — not a bot.", "message-circle"),
          ],
        },
        {
          id: "about-brand-card",
          type: "container",
          name: "Carte de la marque",
          props: {},
          style: {
            width: "100%",
            direction: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 10,
            margin: { top: 28 },
            background: { type: "color", color: CARD_BG },
            borderWidth: 1,
            borderColor: CARD_BORDER,
            radius: 18,
            padding: { top: 22, right: 20, bottom: 18, left: 20 },
          },
          children: [
            brandRow("about-brand", 30, 22, 0),
            {
              id: "about-brand-tagline",
              type: "text",
              name: "Slogan",
              props: { text: "Feel Beautiful, Pay Less. Quality beauty essentials at prices that make sense." },
              style: { fontSize: 15, lineHeight: 1.45, color: "#2b2b2b" },
              mobile: { fontSize: 13 },
            },
            {
              id: "about-brand-site",
              type: "button",
              name: "Adresse du site",
              props: { label: "glam4lesslb.com", variant: "solid", hoverBg: "#fff3f6" },
              link: { type: "page", value: "home" },
              style: {
                background: { type: "color", color: "#ffffff" },
                color: "#141414",
                borderWidth: 1,
                borderColor: "#ead0d6",
                radius: 999,
                fontSize: 15,
                fontWeight: 500,
                padding: { top: 8, bottom: 8, left: 22, right: 22 },
              },
            },
            {
              id: "about-brand-links",
              type: "container",
              name: "Liens",
              props: {},
              style: { direction: "row", justify: "center", gap: 24, wrap: true },
              children: [
                textLink("about-link-shipping", "Shipping & Returns", { type: "page", value: "shipping" }),
                textLink("about-link-contact", "Contact Us", { type: "whatsapp" }),
              ],
            },
          ],
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// FAQ
// ---------------------------------------------------------------------------

const FAQ: PageDoc = {
  title: "FAQ — Glam4Less",
  description: "Answers to the questions we get the most: ordering, delivery, payment and returns.",
  header: "simple",
  footer: true,
  background: "#fef4f5",
  sections: [
    {
      id: "faq-main",
      type: "section",
      name: "Questions fréquentes",
      props: { contentWidth: 720 },
      style: { padding: { top: 56, bottom: 56, left: 24, right: 24 }, direction: "column" },
      mobile: { padding: { top: 36, bottom: 40, left: 16, right: 16 } },
      children: [
        {
          id: "faq-title",
          type: "heading",
          name: "Titre",
          props: { text: "Frequently Asked Questions", level: 1 },
          style: { fontFamily: "theme:display", fontSize: 40, fontWeight: 400, lineHeight: 1.2, textAlign: "center", color: "#1c1c1c", margin: { bottom: 10 } },
          mobile: { fontSize: 30 },
        },
        {
          id: "faq-intro",
          type: "text",
          name: "Introduction",
          props: { text: "Everything you need to know before you order. Still have a question? We reply on WhatsApp." },
          style: { fontSize: 16, lineHeight: 1.5, textAlign: "center", color: "#2b2b2b", margin: { bottom: 32 } },
          mobile: { fontSize: 15, margin: { bottom: 24 } },
        },
        {
          id: "faq-list",
          type: "accordion",
          name: "Questions",
          props: {
            items: [
              {
                q: "How do I place an order?",
                a: "Add your favourites to the cart, tap “Proceed to Checkout” and fill in your name, phone number and address. We then confirm your order with you on WhatsApp.",
              },
              { q: "Do I need an account?", a: "No account needed — just your name, phone number and delivery address." },
              { q: "How do I pay?", a: "Cash on delivery: you pay when your package arrives. No online payment needed." },
              {
                q: "How much is delivery and how long does it take?",
                a: [
                  { t: "Delivery starts at " },
                  { t: "{fee}", b: true },
                  { t: " for most areas in Lebanon and is free on orders over " },
                  { t: "{threshold}", b: true },
                  { t: ". It usually takes 2–4 business days." },
                ],
              },
              {
                q: "Can I track my order?",
                a: "Yes. After ordering you get a tracking link, and the person icon at the top of the site lists the orders placed from your phone.",
              },
              {
                q: "Can I return a product?",
                a: "For hygiene reasons, opened or used products can't be returned. If your order arrives damaged, incorrect or faulty, message us on WhatsApp within 24 hours with a photo and we'll sort it out.",
              },
            ],
          },
          style: { width: "100%" },
        },
        {
          id: "faq-help",
          type: "button",
          name: "Bouton WhatsApp",
          props: { label: "Ask us on WhatsApp", icon: "whatsapp", iconPosition: "left", iconSize: 16, variant: "solid", hoverBg: "#20bc5a" },
          link: { type: "whatsapp" },
          style: {
            background: { type: "color", color: "#25D366" },
            color: "#ffffff",
            fontSize: 15,
            fontWeight: 600,
            radius: 999,
            align: "center",
            margin: { top: 32 },
            padding: { top: 12, bottom: 12, left: 22, right: 22 },
          },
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
              color: ICON_COLOR,
              width: "32px",
              height: "32px",
              radius: 999,
              background: { type: "color", color: ICON_BG },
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
          background: { type: "color", color: CARD_BG },
          borderWidth: 1,
          borderColor: CARD_BORDER,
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
  background: "#fef4f5",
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
                    color: ICON_COLOR,
                    width: "32px",
                    height: "32px",
                    radius: 999,
                    background: { type: "color", color: ICON_BG },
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

function socialIcon(id: string, icon: string, label: string, link: Node["link"]): Node {
  return {
    id,
    type: "icon",
    name: label,
    props: { icon, size: 26, strokeWidth: 1.7, label },
    link,
    style: { color: INK },
    anim: { hover: "grow" },
  };
}

function footerLink(id: string, label: string, link: Node["link"]): Node {
  return {
    id,
    type: "button",
    props: { label, variant: "link", hoverColor: "var(--glam-accent)" },
    link,
    style: { fontSize: 15, lineHeight: 1.4, color: INK, whiteSpace: "nowrap" },
    mobile: { fontSize: 14 },
  };
}

const FOOTER: Node[] = [
  {
    id: "footer-main",
    type: "section",
    name: "Pied de page",
    props: { contentWidth: 1280 },
    style: {
      background: { type: "color", color: "var(--glam-section)" },
      margin: { top: 28 },
      padding: { top: 26, bottom: 26, left: 30, right: 30 },
      direction: "column",
    },
    mobile: { padding: { top: 28, bottom: 28, left: 16, right: 16 } },
    children: [
      {
        id: "footer-row",
        type: "container",
        name: "Ligne",
        props: {},
        style: { columns: 3, alignItems: "center", gap: 24 },
        mobile: { columns: 1, gap: 18 },
        children: [
          {
            id: "footer-logo",
            type: "text",
            name: "Logo",
            props: { text: WORDMARK },
            link: { type: "page", value: "home" },
            style: { fontFamily: "Gilda Display", fontSize: 34, lineHeight: 1.2, color: INK, whiteSpace: "nowrap", width: "fit-content" },
            mobile: { fontSize: 30, align: "center" },
          },
          {
            id: "footer-social",
            type: "container",
            name: "Réseaux sociaux",
            props: {},
            style: { direction: "row", justify: "center", alignItems: "center", gap: 30 },
            children: [
              socialIcon("footer-instagram", "instagram", "Instagram", { type: "instagram" }),
              socialIcon("footer-tiktok", "tiktok", "TikTok", { type: "tiktok" }),
              socialIcon("footer-whatsapp", "whatsapp", "WhatsApp", { type: "whatsapp" }),
            ],
          },
          {
            id: "footer-links",
            type: "container",
            name: "Liens",
            props: {},
            style: { direction: "row", justify: "end", alignItems: "center", gap: 24, wrap: true },
            mobile: { justify: "center", gap: 20 },
            children: [
              footerLink("footer-contact", "Contact Us", { type: "whatsapp" }),
              footerLink("footer-faq", "FAQ", { type: "page", value: "faq" }),
              footerLink("footer-shipping", "Shipping", { type: "page", value: "shipping" }),
            ],
          },
        ],
      },
    ],
  },
];

/**
 * 1: first version
 * 2: rows of products and "Shop by brand" on the home page (see normalize.ts)
 */
export const CONTENT_VERSION = 2;

export function defaultContent(): SiteContent {
  return structuredClone({
    version: CONTENT_VERSION,
    theme: DEFAULT_THEME,
    header: DEFAULT_HEADER,
    footer: FOOTER,
    pages: { home: HOME, about: ABOUT, shipping: SHIPPING, faq: FAQ },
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
