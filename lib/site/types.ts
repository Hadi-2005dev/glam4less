// Shape of everything the visual editor can change. The whole site is stored
// as one JSON document (table site_content, rows "draft" and "published").

export type Color = string; // "#rrggbb", "#rrggbbaa", "rgba(...)", "var(--primary)", "transparent" or ""

export type Breakpoint = "desktop" | "mobile";

/** One run of formatted text. `\n` inside `t` is a line break. */
export type Run = {
  t: string;
  b?: boolean; // bold
  i?: boolean; // italic
  u?: boolean; // underline
  s?: boolean; // strike-through
  c?: Color; // color
  h?: string; // link href
  f?: string; // font ("theme:script" or a font name), e.g. one fancy letter in a title
  z?: number; // size relative to the surrounding text (1.5 = 50% bigger)
};
export type RichText = string | Run[];

export type LinkType =
  | "none"
  | "url"
  | "page"
  | "category"
  | "products"
  | "product"
  | "whatsapp"
  | "instagram"
  | "tiktok"
  | "facebook"
  | "phone"
  | "email";

export type LinkTarget = {
  type: LinkType;
  value?: string; // url, page key, category name, product id, phone, email, WhatsApp message
  newTab?: boolean;
};

export type Background = {
  type: "none" | "color" | "gradient" | "image" | "video";
  color?: Color;
  from?: Color;
  via?: Color;
  to?: Color;
  angle?: number;
  radial?: boolean;
  image?: string;
  video?: string;
  size?: "cover" | "contain" | "auto";
  position?: string; // "center", "top", "bottom", "left", "right", "top left"...
  repeat?: boolean;
  fixed?: boolean;
  overlay?: Color; // drawn on top of an image/video background
};

export type Spacing = { top?: number; right?: number; bottom?: number; left?: number };

export type StyleProps = {
  // typography
  fontFamily?: string; // "theme:display" | "theme:sans" | "theme:script" | a font name
  fontSize?: number;
  fontWeight?: number;
  italic?: boolean;
  underline?: boolean;
  transform?: "none" | "uppercase" | "lowercase" | "capitalize";
  letterSpacing?: number;
  lineHeight?: number;
  color?: Color;
  textAlign?: "left" | "center" | "right" | "justify";
  textShadow?: "none" | "soft" | "strong" | "glow" | "outline";
  whiteSpace?: "normal" | "nowrap";
  // box
  width?: string; // "auto" | "100%" | "320px"
  maxWidth?: string;
  grow?: boolean; // inside a row: take all the space left (e.g. a line between a title and a link)
  height?: string;
  minHeight?: string;
  padding?: Spacing;
  margin?: Spacing;
  align?: "start" | "center" | "end" | "stretch"; // place inside the parent
  background?: Background;
  borderWidth?: number;
  borderStyle?: "solid" | "dashed" | "dotted" | "double";
  borderColor?: Color;
  borderSides?: "all" | "top" | "bottom" | "left" | "right" | "y" | "x";
  radius?: number;
  shadow?: "none" | "sm" | "md" | "lg" | "xl" | "glow" | "inner";
  opacity?: number; // 0-100
  rotate?: number; // deg
  offsetX?: number; // px nudge
  offsetY?: number;
  zIndex?: number;
  blur?: number; // backdrop blur (glass effect), px
  // layout of children (sections, containers)
  direction?: "row" | "column";
  wrap?: boolean;
  gap?: number;
  justify?: "start" | "center" | "end" | "between" | "around" | "evenly";
  alignItems?: "start" | "center" | "end" | "stretch" | "baseline";
  columns?: number; // > 0 turns the container into a grid
  // media
  objectFit?: "cover" | "contain" | "fill";
  objectPosition?: string;
  aspectRatio?: string; // "auto" | "1/1" | "4/3" | "16/9" ...
  grayscale?: number; // 0-100
  brightness?: number; // 100 = normal
  contrast?: number;
  saturate?: number;
  sepia?: number;
  hueRotate?: number;
  blurImage?: number;
  // visibility
  hidden?: boolean;
};

export type EntranceAnimation =
  | "none"
  | "fade"
  | "fade-up"
  | "fade-down"
  | "fade-left"
  | "fade-right"
  | "zoom-in"
  | "zoom-out"
  | "flip"
  | "bounce"
  | "blur"
  | "slide-up"
  | "rotate";

export type LoopAnimation =
  | "none"
  | "pulse"
  | "float"
  | "spin"
  | "wiggle"
  | "heartbeat"
  | "swing"
  | "shine"
  | "bounce";

export type HoverEffect =
  | "none"
  | "lift"
  | "lift-zoom"
  | "grow"
  | "shrink"
  | "glow"
  | "tilt"
  | "brighten"
  | "zoom";

export type Animation = {
  entrance?: EntranceAnimation;
  duration?: number; // ms
  delay?: number; // ms
  loop?: LoopAnimation;
  loopDuration?: number; // seconds per cycle
  hover?: HoverEffect;
};

/** Position inside a free composition ("canvas"), in % of the canvas. */
export type FreePos = {
  x: number;
  y: number;
  w: number;
  h?: number; // % of the canvas height; omitted = content height
};

export type NodeType =
  | "section"
  | "container"
  | "canvas"
  | "slider"
  | "heading"
  | "text"
  | "image"
  | "video"
  | "lottie"
  | "button"
  | "icon"
  | "spacer"
  | "divider"
  | "accordion"
  | "products"
  | "brands"
  | "embed";

export type Node = {
  id: string;
  type: NodeType;
  name?: string; // label shown in the editor's structure panel
  props: Record<string, unknown>;
  style?: StyleProps; // desktop (and default for mobile)
  mobile?: StyleProps; // mobile overrides
  anim?: Animation;
  link?: LinkTarget;
  pos?: FreePos; // only for children of a canvas
  mpos?: FreePos; // mobile position inside a canvas
  locked?: boolean; // cannot be deleted (the main product catalog)
  children?: Node[];
};

export type PageHeaderMode = "main" | "simple" | "none";

export type PageDoc = {
  title: string; // shown in the browser tab and on Google
  description?: string;
  header: PageHeaderMode;
  footer: boolean;
  background?: Color;
  sections: Node[];
  system?: boolean; // home/about/shipping cannot be deleted
};

export type NavChild = { id: string; label: string; link: LinkTarget; icon?: string };
export type NavItem = { id: string; label: string; link: LinkTarget; children?: NavChild[] };

export type HeaderConfig = {
  topbar: {
    show: boolean;
    text: RichText;
    bg: Color;
    color: Color;
    fontSize: number;
    mobileFontSize: number;
    showHeart: boolean;
    link: LinkTarget;
    marquee: boolean;
    /** Extra messages shown one after the other after `text` (every few seconds). */
    more: string[];
  };
  logo: {
    mode: "image" | "text";
    src: string;
    alt: string;
    height: number;
    mobileHeight: number;
    // text logo (mode "text"): written with a font, one letter can have its own color
    text: RichText;
    font: string;
    size: number;
    mobileSize: number;
    weight: number;
    letterSpacing: number;
    color: Color;
  };
  bg: Color;
  navBg: Color;
  color: Color;
  activeColor: Color;
  iconColor: Color;
  badgeBg: Color;
  badgeColor: Color;
  height: number; // desktop logo row height (px)
  mobileHeight: number;
  navFontSize: number;
  navFontFamily: string;
  navGap: number;
  sticky: boolean;
  showSearch: boolean;
  showAccount: boolean; // person icon next to the cart
  accountLink: LinkTarget;
  shadow: boolean;
  nav: NavItem[];
  mobileCategoryPills: boolean;
  /** Bar at the bottom of the screen on phones: home, search, favorites, cart */
  mobileBar: boolean;
  pillActiveBg: Color;
  pillActiveColor: Color;
  pillBg: Color;
  pillColor: Color;
  drawer: {
    title: string;
    showCategories: boolean;
    categoriesTitle: string;
    allLabel: string;
    links: NavChild[];
  };
  simple: {
    backLabel: string;
    bg: Color;
    color: Color;
    showLogo: boolean;
    brandColor: Color; // color of the shop name next to the small logo
    showIcons: boolean; // search + cart on the right
    icon: string; // small round logo (product page header, footer brand)
  };
};

export type ThemeColorKey =
  | "background"
  | "foreground"
  | "card"
  | "cardForeground"
  | "primary"
  | "primaryForeground"
  | "secondary"
  | "secondaryForeground"
  | "muted"
  | "mutedForeground"
  | "accent"
  | "accentForeground"
  | "border"
  | "destructive"
  | "glamTopbar"
  | "glamHeader"
  | "glamSection"
  | "glamInk"
  | "glamAccent"
  | "glamLine";

export type Theme = {
  colors: Record<ThemeColorKey, Color>;
  fonts: { display: string; sans: string; script: string };
  radius: number;
  baseFontSize: number;
  buttonRadius: number;
};

export type IntroStyle = "doors" | "curtain" | "shutter" | "lift" | "zoom";
export type IntroRibbonColor = "pink" | "red" | "black" | "gold" | "white";

export type IntroSettings = {
  enabled: boolean;
  /** How the poster opens onto the shop. */
  style: IntroStyle;
  image: string;
  ribbonColor: IntroRibbonColor;
  /** Small text at the top of the poster (e.g. "SHOP NOW"). */
  topText: string;
  /** Ribbons forming an X; each has a text on each side of the crossing. */
  ribbon1: [string, string];
  ribbon2: [string, string];
  hint: string;
  sound: boolean;
  /** Uploaded sound; empty = the built-in door sound. */
  soundUrl: string;
  /** Seconds before the doors open on their own (silently) if nobody taps; 0 = wait for a tap. */
  autoOpen: number;
};

export type Settings = {
  siteName: string;
  whatsappNumber: string; // digits only, with country code; empty = env default
  instagramUrl: string;
  communityUrl: string;
  tiktokUrl: string;
  facebookUrl: string;
  email: string;
  phone: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  /** Delivery areas besides Beirut (Beirut uses deliveryFee). fee null = "to be confirmed on WhatsApp". */
  deliveryZones: { name: string; fee: number | null }[];
  currency: string;
  /** Full-screen promo poster shown when a visitor opens the site, then opened like two doors. */
  intro: IntroSettings;
  categories: string[];
  seoTitle: string;
  seoDescription: string;
  productCard: {
    radius: number;
    showRating: boolean;
    showCategory: boolean;
    showBadges: boolean;
    showAddButton: boolean;
    imageRatio: string;
    imageFit: "cover" | "contain";
    bg: Color;
    titleColor: Color;
    priceColor: Color;
    buttonBg: Color;
    buttonColor: Color;
    shadow: "none" | "sm" | "md" | "lg";
    hover: "none" | "lift" | "zoom" | "lift-zoom";
    layout: "classic" | "boutique"; // boutique: centered text and a full "Add to cart" button
    align: "left" | "center";
    border: boolean;
    imageBg: Color; // "" = a soft tint per product
    titleFont: string; // "theme:sans" or a font name; also used for the title of the product page
    titleWeight: number;
    titleSize: number;
    titleUppercase: boolean;
    priceSize: number;
    buttonRadius: number;
  };
};

export type SiteContent = {
  version: number;
  theme: Theme;
  header: HeaderConfig;
  footer: Node[];
  pages: Record<string, PageDoc>;
  texts: Record<string, string>;
  settings: Settings;
};

/** What the editor can point at. */
export type EditTarget =
  | { kind: "node"; id: string }
  | { kind: "header"; part: string }
  | { kind: "text"; key: string }
  | { kind: "theme" };
