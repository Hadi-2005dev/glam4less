// Ready-made blocks and sections offered by the editor's "Ajouter" panel.
// Every factory returns fresh nodes (new ids each time).
import type { Node, NodeType } from "./types";
import { cloneWithNewIds } from "./tree";

export type Preset = {
  key: string;
  label: string;
  description?: string;
  icon: string; // SiteIcon name
  make: () => Node;
};

const SAMPLE = {
  hero: "/redesign/hero.jpg",
  lips: "/redesign/cat-lips.jpg",
  eyes: "/redesign/cat-eyes.jpg",
  face: "/redesign/cat-face.jpg",
  skin: "/redesign/cat-skincare.jpg",
  perfume: "/redesign/cat-perfume.jpg",
  about: "/about-hero-3.jpg",
};

const fresh = (n: Node) => cloneWithNewIds(n);
const id = "x"; // replaced by cloneWithNewIds

// ---------------------------------------------------------------------------
// Blocks
// ---------------------------------------------------------------------------

export function headingBlock(text = "Votre titre ici"): Node {
  return {
    id,
    type: "heading",
    name: "Titre",
    props: { text, level: 2 },
    style: { fontFamily: "theme:display", fontSize: 36, fontWeight: 700, lineHeight: 1.2, color: "var(--foreground)", textAlign: "center" },
    mobile: { fontSize: 28 },
  };
}

export function scriptHeadingBlock(text = "Votre titre"): Node {
  return {
    id,
    type: "heading",
    name: "Titre décoré",
    props: { text, level: 2, decoration: "flourish", heart: true },
    style: { fontFamily: "theme:script", fontSize: 48, fontWeight: 400, lineHeight: 1, color: "var(--glam-ink)", textAlign: "center" },
    mobile: { fontSize: 34 },
  };
}

export function textBlock(text = "Écrivez votre texte ici. Double-cliquez dessus pour le modifier directement sur la page."): Node {
  return {
    id,
    type: "text",
    name: "Texte",
    props: { text },
    style: { fontSize: 16, lineHeight: 1.6, color: "var(--muted-foreground)", textAlign: "center", maxWidth: "640px" },
    mobile: { fontSize: 15 },
  };
}

export function imageBlock(src = ""): Node {
  return {
    id,
    type: "image",
    name: "Image",
    props: { src, alt: "" },
    style: { width: "100%", maxWidth: "560px", aspectRatio: "4/3", objectFit: "cover", radius: 16 },
  };
}

export function videoBlock(): Node {
  return {
    id,
    type: "video",
    name: "Vidéo",
    props: { src: "", autoplay: false, loop: false, muted: false, controls: true },
    style: { width: "100%", maxWidth: "760px", aspectRatio: "16/9", radius: 16 },
  };
}

export function lottieBlock(src = ""): Node {
  return {
    id,
    type: "lottie",
    name: "Animation",
    props: { src, loop: true, speed: 1 },
    style: { width: "240px", aspectRatio: "1/1" },
  };
}

export function buttonBlock(label = "Découvrir", variant = "solid"): Node {
  return {
    id,
    type: "button",
    name: "Bouton",
    props: { label, variant, icon: "arrow-right", iconPosition: "right", iconSize: 18 },
    link: { type: "products" },
    style: { fontSize: 15 },
  };
}

export function whatsappButtonBlock(): Node {
  return {
    id,
    type: "button",
    name: "Bouton WhatsApp",
    props: { label: "Écrivez-nous sur WhatsApp", variant: "solid", icon: "whatsapp", iconPosition: "left", iconSize: 18, hoverBg: "#20bc5a" },
    link: { type: "whatsapp" },
    style: { fontSize: 15, background: { type: "color", color: "#25D366" }, color: "#ffffff" },
  };
}

export function iconBlock(icon = "heart"): Node {
  return {
    id,
    type: "icon",
    name: "Icône",
    props: { icon, size: 40, strokeWidth: 1.5 },
    style: { color: "var(--primary)" },
  };
}

export function spacerBlock(): Node {
  return { id, type: "spacer", name: "Espace", props: {}, style: { height: "40px" } };
}

export function dividerBlock(): Node {
  return {
    id,
    type: "divider",
    name: "Séparateur",
    props: { symbol: "✦", thickness: 1 },
    style: { width: "100%", maxWidth: "480px", color: "var(--glam-accent)", margin: { top: 8, bottom: 8 } },
  };
}

export function accordionBlock(): Node {
  return {
    id,
    type: "accordion",
    name: "Questions / réponses",
    props: {
      items: [
        { q: "How long does delivery take?", a: "Orders are delivered within 2–4 business days anywhere in Lebanon." },
        { q: "How do I pay?", a: "Cash on delivery — you pay when your order arrives." },
        { q: "Are the products original?", a: "Yes, 100% authentic products from the brands you love." },
      ],
    },
    style: { width: "100%", maxWidth: "720px", textAlign: "left", fontSize: 15, color: "var(--foreground)" },
  };
}

export function productsBlock(source = "bestsellers"): Node {
  return {
    id,
    type: "products",
    name: "Produits",
    props: { source, category: "", limit: 8, columnsDesktop: 4, columnsMobile: 2, gap: 12, showCount: false },
    style: { width: "100%" },
  };
}

export function boxBlock(children: Node[] = []): Node {
  return {
    id,
    type: "container",
    name: "Boîte",
    props: {},
    style: {
      direction: "column",
      alignItems: "center",
      gap: 12,
      padding: { top: 24, right: 24, bottom: 24, left: 24 },
      radius: 16,
      background: { type: "color", color: "var(--card)" },
      width: "100%",
    },
    children,
  };
}

export function columnsBlock(count: number): Node {
  return {
    id,
    type: "container",
    name: `${count} colonnes`,
    props: {},
    style: { columns: count, gap: 24, width: "100%", maxWidth: "1100px" },
    mobile: { columns: 1, gap: 16 },
    children: Array.from({ length: count }, () => boxBlock([headingBlockSmall("Titre"), textBlock("Un petit texte pour décrire.")])),
  };
}

function headingBlockSmall(text: string): Node {
  return {
    ...headingBlock(text),
    props: { text, level: 3 },
    style: { fontFamily: "theme:display", fontSize: 22, fontWeight: 700, lineHeight: 1.25, color: "var(--foreground)", textAlign: "center" },
    mobile: { fontSize: 20 },
  };
}

export function canvasBlock(children: Node[] = []): Node {
  return {
    id,
    type: "canvas",
    name: "Composition libre",
    props: { height: 520, maxWidth: 1200, mobileLayout: false, mobileHeight: 640 },
    style: { width: "100%" },
    children,
  };
}

export function sliderBlock(images: string[] = [SAMPLE.hero, SAMPLE.about]): Node {
  return {
    id,
    type: "slider",
    name: "Diaporama",
    props: { autoplay: 5, arrows: true, dots: true, ratio: "16/7", mobileRatio: "4/5", effect: "fade" },
    style: { width: "100%" },
    children: images.map((src, i) => ({ ...imageBlock(src), name: `Diapositive ${i + 1}`, style: { objectFit: "cover" } })),
  };
}

export const BLOCKS: Preset[] = [
  { key: "heading", label: "Titre", icon: "type", make: () => fresh(headingBlock()) },
  { key: "script", label: "Titre décoré", icon: "sparkles", make: () => fresh(scriptHeadingBlock()) },
  { key: "text", label: "Texte", icon: "align-left", make: () => fresh(textBlock()) },
  { key: "image", label: "Image", icon: "image", make: () => fresh(imageBlock()) },
  { key: "video", label: "Vidéo", icon: "video", make: () => fresh(videoBlock()) },
  { key: "lottie", label: "Animation", icon: "wand-sparkles", make: () => fresh(lottieBlock()) },
  { key: "button", label: "Bouton", icon: "mouse-pointer-click", make: () => fresh(buttonBlock()) },
  { key: "whatsapp", label: "Bouton WhatsApp", icon: "whatsapp", make: () => fresh(whatsappButtonBlock()) },
  { key: "icon", label: "Icône", icon: "heart", make: () => fresh(iconBlock()) },
  { key: "divider", label: "Séparateur", icon: "minus", make: () => fresh(dividerBlock()) },
  { key: "spacer", label: "Espace", icon: "move-vertical", make: () => fresh(spacerBlock()) },
  { key: "accordion", label: "Questions", icon: "list", make: () => fresh(accordionBlock()) },
  { key: "products", label: "Produits", icon: "shopping-bag", make: () => fresh(productsBlock()) },
  { key: "productrow", label: "Rangée qui glisse", icon: "gallery-horizontal", make: () => fresh({ ...productsBlock("new"), name: "Rangée de produits", props: { ...productsBlock("new").props, layout: "row", limit: 12, gap: 24 } }) },
  { key: "brands", label: "Marques", icon: "star", make: () => fresh({ id, type: "brands", name: "Marques", props: { limit: 8, showCount: true }, style: { width: "100%" } }) },
  { key: "box", label: "Boîte", icon: "square", make: () => fresh(boxBlock([textBlock("Contenu de la boîte")])) },
  { key: "columns2", label: "2 colonnes", icon: "columns-2", make: () => fresh(columnsBlock(2)) },
  { key: "columns3", label: "3 colonnes", icon: "columns-3", make: () => fresh(columnsBlock(3)) },
  { key: "slider", label: "Diaporama", icon: "gallery-horizontal", make: () => fresh(sliderBlock()) },
  { key: "canvas", label: "Composition libre", icon: "move", make: () => fresh(canvasBlock(sampleCanvasChildren())) },
];

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

function section(name: string, children: Node[], extra: Partial<Node> = {}): Node {
  return {
    id,
    type: "section",
    name,
    props: { contentWidth: 1100 },
    style: {
      padding: { top: 64, right: 24, bottom: 64, left: 24 },
      direction: "column",
      alignItems: "center",
      gap: 16,
    },
    mobile: { padding: { top: 40, right: 16, bottom: 40, left: 16 } },
    children,
    ...extra,
  };
}

function featureCard(icon: string, title: string, text: string): Node {
  return {
    ...boxBlock([
      {
        id,
        type: "icon",
        name: "Icône",
        props: { icon, size: 22, strokeWidth: 2 },
        style: {
          color: "var(--primary)",
          width: "48px",
          height: "48px",
          radius: 999,
          background: { type: "color", color: "var(--primary)/10" },
        },
      },
      headingBlockSmall(title),
      textBlock(text),
    ]),
    name: title,
  };
}

function testimonial(text: string, name: string): Node {
  return {
    ...boxBlock([
      {
        id,
        type: "text",
        name: "Étoiles",
        props: { text: "★★★★★" },
        style: { color: "#f5a623", fontSize: 18, letterSpacing: 2, textAlign: "center" },
      },
      { ...textBlock(`“${text}”`), style: { fontSize: 15, lineHeight: 1.6, color: "var(--foreground)", textAlign: "center", italic: true } },
      { ...textBlock(name), name: "Nom", style: { fontSize: 14, fontWeight: 700, color: "var(--primary)", textAlign: "center" } },
    ]),
    name: `Avis de ${name}`,
  };
}

function sampleCanvasChildren(): Node[] {
  return [
    {
      ...imageBlock(SAMPLE.lips),
      name: "Photo",
      pos: { x: 6, y: 10, w: 34, h: 80 },
      style: { objectFit: "cover", radius: 24, shadow: "lg", rotate: -3 },
    },
    {
      ...scriptHeadingBlock("Glam for less"),
      name: "Titre",
      props: { text: "Glam for less", level: 2 },
      pos: { x: 46, y: 18, w: 48 },
      style: { fontFamily: "theme:script", fontSize: 72, lineHeight: 1, color: "var(--glam-ink)", textAlign: "left" },
      mobile: undefined,
    },
    {
      ...textBlock("Déplacez chaque élément où vous voulez : faites-le glisser, agrandissez-le avec les poignées."),
      pos: { x: 46, y: 46, w: 44 },
      style: { fontSize: 18, lineHeight: 1.5, color: "var(--foreground)", textAlign: "left" },
      mobile: undefined,
    },
    { ...buttonBlock("Shop now"), pos: { x: 46, y: 70, w: 18 } },
    { ...iconBlock("sparkles"), name: "Étincelle", pos: { x: 88, y: 8, w: 6 }, props: { icon: "sparkles", size: 48, strokeWidth: 1.5 }, anim: { loop: "pulse", loopDuration: 2.5 } },
  ];
}

/** Sale banner in the shop's pink satin style + the products that have a promo price. */
function pinkFridaySection(): Node {
  const ink = "var(--glam-ink)";
  const caps = { transform: "uppercase" as const, color: ink, textAlign: "center" as const, whiteSpace: "normal" as const };
  return section(
    "Pink Friday",
    [
      {
        id,
        type: "container",
        name: "Bannière Pink Friday",
        props: {},
        style: {
          direction: "column",
          alignItems: "center",
          gap: 10,
          width: "100%",
          padding: { top: 56, right: 24, bottom: 56, left: 24 },
          background: { type: "image", image: "/style/hero-satin.jpg", size: "cover", position: "center", color: "#f1b9c7" },
        },
        mobile: { padding: { top: 40, right: 16, bottom: 40, left: 16 }, gap: 8 },
        children: [
          {
            ...textBlock("♡ Today only ♡"),
            name: "Petit texte du haut",
            style: { ...caps, fontSize: 15, fontWeight: 500, letterSpacing: 5, maxWidth: "none" },
            mobile: { fontSize: 12, letterSpacing: 3.5 },
            anim: { entrance: "fade-up", duration: 800 },
          },
          {
            ...headingBlock("Pink Friday"),
            name: "Titre Pink Friday",
            props: { text: [{ t: "♡ Pink Friday ♡" }], level: 2 },
            style: { fontFamily: "Gilda Display", fontSize: 72, fontWeight: 400, lineHeight: 1.05, letterSpacing: 2, ...caps },
            mobile: { fontSize: 40, letterSpacing: 1 },
            anim: { entrance: "fade-up", duration: 800, delay: 100 },
          },
          {
            ...headingBlock("50% OFF"),
            name: "Réduction",
            props: { text: "50% OFF", level: 3 },
            style: { fontFamily: "theme:sans", fontSize: 64, fontWeight: 700, lineHeight: 1, letterSpacing: 1, color: "var(--glam-accent)", textAlign: "center" },
            mobile: { fontSize: 46 },
            anim: { entrance: "zoom-in", duration: 700, delay: 200 },
          },
          {
            ...textBlock("All 100% authentic products"),
            name: "Texte authentique",
            style: { ...caps, fontSize: 17, fontWeight: 600, letterSpacing: 2.5, maxWidth: "none" },
            mobile: { fontSize: 13, letterSpacing: 1.5 },
          },
          {
            ...textBlock("Be ready girls! · While stocks last"),
            name: "Petit texte",
            style: { ...caps, fontSize: 14, fontWeight: 400, letterSpacing: 2, maxWidth: "none", margin: { bottom: 14 } },
            mobile: { fontSize: 12, letterSpacing: 1.2, margin: { bottom: 10 } },
          },
          {
            ...buttonBlock("Shop the sale"),
            name: "Bouton",
            props: { label: "Shop the sale", icon: "arrow-right", iconPosition: "right", iconSize: 18, variant: "solid", hoverBg: "#333333" },
            link: { type: "products" },
            style: {
              background: { type: "color", color: "#141414" },
              color: "#ffffff",
              fontSize: 15,
              fontWeight: 500,
              letterSpacing: 1.5,
              transform: "uppercase",
              radius: 0,
              padding: { top: 13, bottom: 13, left: 36, right: 36 },
            },
            mobile: { fontSize: 13, padding: { top: 12, bottom: 12, left: 26, right: 26 } },
          },
        ],
      },
      {
        ...productsBlock("sale"),
        name: "Produits en promo",
        props: { source: "sale", category: "", limit: 8, fill: false, columnsDesktop: 4, columnsMobile: 2, gap: 24, showCount: false },
        style: { width: "100%", margin: { top: 28 }, padding: { left: 30, right: 30 } },
        mobile: { margin: { top: 20 }, padding: { left: 14, right: 14 } },
      },
    ],
    {
      props: { contentWidth: 1280 },
      style: { padding: { top: 0, right: 0, bottom: 40, left: 0 }, direction: "column", alignItems: "center", gap: 0 },
      mobile: { padding: { top: 0, right: 0, bottom: 28, left: 0 } },
    }
  );
}

export const SECTIONS: Preset[] = [
  {
    key: "pink-friday",
    label: "Promo Pink Friday",
    description: "Bannière rose « 50% OFF » + les produits en promo",
    icon: "sparkles",
    make: () => fresh(pinkFridaySection()),
  },
  {
    key: "empty",
    label: "Section vide",
    description: "Une zone libre à remplir",
    icon: "square-dashed",
    make: () => fresh(section("Section", [])),
  },
  {
    key: "banner",
    label: "Grande bannière",
    description: "Photo de fond, titre et bouton",
    icon: "panel-top",
    make: () =>
      fresh(
        section(
          "Bannière",
          [
            { ...headingBlock("New collection"), style: { fontFamily: "theme:display", fontSize: 56, fontWeight: 700, color: "#ffffff", textAlign: "center", textShadow: "soft" }, mobile: { fontSize: 36 } },
            { ...textBlock("Discover the latest beauty must-haves at prices you'll love."), style: { fontSize: 18, color: "#ffffff", textAlign: "center", maxWidth: "560px" } },
            buttonBlock("Shop now"),
          ],
          {
            style: {
              padding: { top: 120, right: 24, bottom: 120, left: 24 },
              direction: "column",
              alignItems: "center",
              justify: "center",
              gap: 20,
              minHeight: "480px",
              background: { type: "image", image: SAMPLE.about, size: "cover", position: "center", overlay: "rgba(42, 21, 32, 0.35)" },
            },
            mobile: { padding: { top: 72, right: 16, bottom: 72, left: 16 }, minHeight: "380px" },
            anim: undefined,
          }
        )
      ),
  },
  {
    key: "text-image",
    label: "Texte + photo",
    description: "Un texte à côté d'une image",
    icon: "layout-panel-left",
    make: () =>
      fresh(
        section("Texte et photo", [
          {
            id,
            type: "container",
            name: "Rangée",
            props: {},
            style: { direction: "row", gap: 48, alignItems: "center", width: "100%" },
            mobile: { direction: "column", gap: 24 },
            children: [
              {
                id,
                type: "container",
                name: "Texte",
                props: {},
                style: { direction: "column", gap: 16, alignItems: "start", width: "100%" },
                mobile: { alignItems: "center" },
                children: [
                  { ...headingBlock("Our story"), style: { fontFamily: "theme:display", fontSize: 36, fontWeight: 700, color: "var(--foreground)", textAlign: "left" }, mobile: { fontSize: 28, textAlign: "center" } },
                  { ...textBlock("Tell your customers who you are, what you love and why they will love shopping with you."), style: { fontSize: 16, lineHeight: 1.6, color: "var(--muted-foreground)", textAlign: "left" }, mobile: { textAlign: "center" } },
                  buttonBlock("Shop now"),
                ],
              },
              { ...imageBlock(SAMPLE.face), style: { width: "100%", aspectRatio: "4/5", objectFit: "cover", radius: 24, shadow: "lg" }, anim: { entrance: "fade-left" } },
            ],
          },
        ])
      ),
  },
  {
    key: "image-text",
    label: "Photo + texte",
    description: "Une image à côté d'un texte",
    icon: "layout-panel-left",
    make: () =>
      fresh(
        section("Photo et texte", [
          {
            id,
            type: "container",
            name: "Rangée",
            props: {},
            style: { direction: "row", gap: 48, alignItems: "center", width: "100%" },
            mobile: { direction: "column", gap: 24 },
            children: [
              { ...imageBlock(SAMPLE.eyes), style: { width: "100%", aspectRatio: "4/5", objectFit: "cover", radius: 24, shadow: "lg" }, anim: { entrance: "fade-right" } },
              {
                id,
                type: "container",
                name: "Texte",
                props: {},
                style: { direction: "column", gap: 16, alignItems: "start", width: "100%" },
                mobile: { alignItems: "center" },
                children: [
                  { ...headingBlock("Why Glam4Less?"), style: { fontFamily: "theme:display", fontSize: 36, fontWeight: 700, color: "var(--foreground)", textAlign: "left" }, mobile: { fontSize: 28, textAlign: "center" } },
                  { ...textBlock("Real brands, real prices, real people answering your messages."), style: { fontSize: 16, lineHeight: 1.6, color: "var(--muted-foreground)", textAlign: "left" }, mobile: { textAlign: "center" } },
                  buttonBlock("Learn more", "outline"),
                ],
              },
            ],
          },
        ])
      ),
  },
  {
    key: "features",
    label: "3 atouts",
    description: "Trois cartes avec icône",
    icon: "layout-grid",
    make: () =>
      fresh(
        section("Nos atouts", [
          headingBlock("Why you'll love us"),
          {
            id,
            type: "container",
            name: "Cartes",
            props: {},
            style: { columns: 3, gap: 20, width: "100%", margin: { top: 16 } },
            mobile: { columns: 1, gap: 12 },
            children: [
              featureCard("tag", "Best prices", "Your favorite brands without the markup."),
              featureCard("truck", "Fast delivery", "Delivered in 2–4 days anywhere in Lebanon."),
              featureCard("message-circle", "Real support", "Message us on WhatsApp, a real person answers."),
            ],
          },
        ])
      ),
  },
  {
    key: "gallery",
    label: "Galerie photos",
    description: "Une grille d'images",
    icon: "images",
    make: () =>
      fresh(
        section("Galerie", [
          scriptHeadingBlock("Gallery"),
          {
            id,
            type: "container",
            name: "Grille",
            props: {},
            style: { columns: 3, gap: 16, width: "100%" },
            mobile: { columns: 2, gap: 10 },
            children: [SAMPLE.lips, SAMPLE.eyes, SAMPLE.face, SAMPLE.skin, SAMPLE.perfume, SAMPLE.hero].map((src) => ({
              ...imageBlock(src),
              style: { width: "100%", aspectRatio: "1/1", objectFit: "cover" as const, radius: 16 },
              anim: { hover: "zoom" as const, entrance: "fade-up" as const },
            })),
          },
        ])
      ),
  },
  {
    key: "featured-products",
    label: "Produits phares",
    description: "Vos best-sellers",
    icon: "star",
    make: () => fresh(section("Produits phares", [scriptHeadingBlock("Best Sellers"), productsBlock("bestsellers")])),
  },
  {
    key: "new-products",
    label: "Nouveautés",
    description: "Les produits marqués « New »",
    icon: "sparkles",
    make: () => fresh(section("Nouveautés", [scriptHeadingBlock("New In"), productsBlock("new")])),
  },
  {
    key: "sale-products",
    label: "Promotions",
    description: "Les produits en promo",
    icon: "badge-percent",
    make: () => fresh(section("Promotions", [scriptHeadingBlock("On Sale"), productsBlock("sale")])),
  },
  {
    key: "testimonials",
    label: "Avis clientes",
    description: "Trois témoignages",
    icon: "message-circle",
    make: () =>
      fresh(
        section("Avis clientes", [
          scriptHeadingBlock("Happy Customers"),
          {
            id,
            type: "container",
            name: "Avis",
            props: {},
            style: { columns: 3, gap: 20, width: "100%" },
            mobile: { columns: 1, gap: 12 },
            children: [
              testimonial("Fast delivery and everything was original. I'll order again!", "Maya"),
              testimonial("The best prices in Lebanon, and they answer so quickly on WhatsApp.", "Nour"),
              testimonial("My lip gloss arrived in 2 days, obsessed!", "Lea"),
            ],
          },
        ])
      ),
  },
  {
    key: "faq",
    label: "Questions fréquentes",
    description: "Questions / réponses",
    icon: "list",
    make: () => fresh(section("Questions fréquentes", [headingBlock("FAQ"), accordionBlock()])),
  },
  {
    key: "video",
    label: "Vidéo",
    description: "Un titre et une vidéo",
    icon: "video",
    make: () => fresh(section("Vidéo", [headingBlock("Watch"), videoBlock()])),
  },
  {
    key: "cta",
    label: "Appel à l'action",
    description: "Bandeau coloré avec bouton",
    icon: "megaphone",
    make: () =>
      fresh(
        section(
          "Appel à l'action",
          [
            { ...headingBlock("Questions? We're here for you"), style: { fontFamily: "theme:display", fontSize: 34, fontWeight: 700, color: "#ffffff", textAlign: "center" }, mobile: { fontSize: 26 } },
            { ...textBlock("Message us and we'll help you pick the perfect products."), style: { fontSize: 16, color: "rgba(255,255,255,0.9)", textAlign: "center", maxWidth: "560px" } },
            whatsappButtonBlock(),
          ],
          {
            style: {
              padding: { top: 56, right: 24, bottom: 56, left: 24 },
              direction: "column",
              alignItems: "center",
              gap: 16,
              background: { type: "gradient", from: "var(--primary)", to: "var(--glam-accent)", angle: 135 },
            },
          }
        )
      ),
  },
  {
    key: "slider",
    label: "Diaporama",
    description: "Plusieurs images qui défilent",
    icon: "gallery-horizontal",
    make: () =>
      fresh({
        ...section("Diaporama", [sliderBlock([SAMPLE.hero, SAMPLE.about, SAMPLE.lips])]),
        props: { contentWidth: 0 },
        style: { padding: { top: 0, right: 0, bottom: 0, left: 0 }, direction: "column" },
        mobile: undefined,
      }),
  },
  {
    key: "canvas",
    label: "Composition libre",
    description: "Placez les éléments où vous voulez",
    icon: "move",
    make: () =>
      fresh({
        ...section("Composition libre", [canvasBlock(sampleCanvasChildren())]),
        props: { contentWidth: 1200 },
      }),
  },
  {
    key: "social",
    label: "Réseaux sociaux",
    description: "Instagram, WhatsApp…",
    icon: "instagram",
    make: () =>
      fresh(
        section("Réseaux sociaux", [
          scriptHeadingBlock("Follow us"),
          {
            id,
            type: "container",
            name: "Boutons",
            props: {},
            style: { direction: "row", wrap: true, justify: "center", gap: 12 },
            children: [
              { ...buttonBlock("Instagram"), props: { label: "Instagram", variant: "solid", icon: "instagram", iconPosition: "left", iconSize: 18 }, link: { type: "instagram" } },
              whatsappButtonBlock(),
            ],
          },
        ])
      ),
  },
];

/** Type names shown in the editor. */
export const TYPE_NAMES: Record<NodeType, string> = {
  section: "Section",
  container: "Boîte",
  canvas: "Composition libre",
  slider: "Diaporama",
  heading: "Titre",
  text: "Texte",
  image: "Image",
  video: "Vidéo",
  lottie: "Animation",
  button: "Bouton",
  icon: "Icône",
  spacer: "Espace",
  divider: "Séparateur",
  accordion: "Questions",
  products: "Produits",
  brands: "Marques",
  embed: "Intégration",
};

export const TYPE_ICONS: Record<NodeType, string> = {
  section: "panel-top",
  container: "square",
  canvas: "move",
  slider: "gallery-horizontal",
  heading: "type",
  text: "align-left",
  image: "image",
  video: "video",
  lottie: "wand-sparkles",
  button: "mouse-pointer-click",
  icon: "heart",
  spacer: "move-vertical",
  divider: "minus",
  accordion: "list",
  products: "shopping-bag",
  brands: "star",
  embed: "code",
};

/** Default size and position of a block dropped into a free composition. */
export function canvasPosFor(node: Node): { x: number; y: number; w: number; h?: number } {
  const w: Partial<Record<NodeType, number>> = { heading: 50, text: 40, button: 20, icon: 6, image: 30, video: 40, lottie: 20, divider: 30, products: 80, brands: 80 };
  return { x: 10, y: 10, w: w[node.type] ?? 30 };
}
