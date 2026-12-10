import type { SiteContent, Theme } from "./types";
import { allNodes } from "./tree";

export type FontCategory = "serif" | "sans" | "script" | "display" | "arabic";

export type FontDef = {
  name: string;
  category: FontCategory;
  /** CSS variable set by next/font in app/layout.tsx (fonts bundled with the site). */
  cssVar?: string;
  /** Google Fonts css2 "family" parameter. */
  google?: string;
  fallback: string;
};

const SERIF = "Georgia, serif";
const SANS = "system-ui, sans-serif";
const SCRIPT = "cursive";

export const FONTS: FontDef[] = [
  { name: "Playfair Display", category: "serif", cssVar: "--font-playfair-display", fallback: SERIF },
  { name: "DM Sans", category: "sans", cssVar: "--font-dm-sans", fallback: SANS },
  { name: "Great Vibes", category: "script", cssVar: "--font-great-vibes", fallback: SCRIPT },
  { name: "Jost", category: "sans", cssVar: "--font-jost", fallback: SANS },
  { name: "Gilda Display", category: "serif", cssVar: "--font-gilda-display", fallback: SERIF },

  { name: "Cormorant Garamond", category: "serif", google: "Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400", fallback: SERIF },
  { name: "Lora", category: "serif", google: "Lora:ital,wght@0,400;0,500;0,600;0,700;1,400", fallback: SERIF },
  { name: "Libre Baskerville", category: "serif", google: "Libre+Baskerville:ital,wght@0,400;0,700;1,400", fallback: SERIF },
  { name: "Bodoni Moda", category: "serif", google: "Bodoni+Moda:ital,wght@0,400;0,500;0,600;0,700;1,400", fallback: SERIF },
  { name: "DM Serif Display", category: "serif", google: "DM+Serif+Display:ital@0;1", fallback: SERIF },
  { name: "Cinzel", category: "serif", google: "Cinzel:wght@400;500;600;700", fallback: SERIF },
  { name: "Marcellus", category: "serif", google: "Marcellus", fallback: SERIF },
  { name: "Italiana", category: "display", google: "Italiana", fallback: SERIF },
  { name: "Abril Fatface", category: "display", google: "Abril+Fatface", fallback: SERIF },
  { name: "Bebas Neue", category: "display", google: "Bebas+Neue", fallback: SANS },
  { name: "Tenor Sans", category: "sans", google: "Tenor+Sans", fallback: SANS },

  { name: "Montserrat", category: "sans", google: "Montserrat:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400", fallback: SANS },
  { name: "Poppins", category: "sans", google: "Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400", fallback: SANS },
  { name: "Inter", category: "sans", google: "Inter:wght@300;400;500;600;700", fallback: SANS },
  { name: "Raleway", category: "sans", google: "Raleway:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400", fallback: SANS },
  { name: "Lato", category: "sans", google: "Lato:ital,wght@0,300;0,400;0,700;1,400", fallback: SANS },
  { name: "Josefin Sans", category: "sans", google: "Josefin+Sans:ital,wght@0,300;0,400;0,600;0,700;1,400", fallback: SANS },
  { name: "Nunito", category: "sans", google: "Nunito:ital,wght@0,300;0,400;0,600;0,700;1,400", fallback: SANS },
  { name: "Quicksand", category: "sans", google: "Quicksand:wght@300;400;500;600;700", fallback: SANS },
  { name: "Outfit", category: "sans", google: "Outfit:wght@300;400;500;600;700", fallback: SANS },
  { name: "Noto Serif Display", category: "serif", google: "Noto+Serif+Display:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400", fallback: SERIF },
  { name: "Prata", category: "serif", google: "Prata", fallback: SERIF },

  { name: "Dancing Script", category: "script", google: "Dancing+Script:wght@400;500;600;700", fallback: SCRIPT },
  { name: "Pacifico", category: "script", google: "Pacifico", fallback: SCRIPT },
  { name: "Parisienne", category: "script", google: "Parisienne", fallback: SCRIPT },
  { name: "Allura", category: "script", google: "Allura", fallback: SCRIPT },
  { name: "Sacramento", category: "script", google: "Sacramento", fallback: SCRIPT },
  { name: "Alex Brush", category: "script", google: "Alex+Brush", fallback: SCRIPT },
  { name: "Pinyon Script", category: "script", google: "Pinyon+Script", fallback: SCRIPT },
  { name: "Satisfy", category: "script", google: "Satisfy", fallback: SCRIPT },
  { name: "Tangerine", category: "script", google: "Tangerine:wght@400;700", fallback: SCRIPT },
  { name: "Cookie", category: "script", google: "Cookie", fallback: SCRIPT },

  { name: "Cairo", category: "arabic", google: "Cairo:wght@300;400;600;700", fallback: SANS },
  { name: "Tajawal", category: "arabic", google: "Tajawal:wght@300;400;500;700", fallback: SANS },
  { name: "Amiri", category: "arabic", google: "Amiri:ital,wght@0,400;0,700;1,400", fallback: SERIF },
  { name: "El Messiri", category: "arabic", google: "El+Messiri:wght@400;500;600;700", fallback: SANS },
];

export const FONT_CATEGORY_LABELS: Record<FontCategory, string> = {
  serif: "Élégantes (avec empattements)",
  sans: "Modernes",
  script: "Manuscrites",
  display: "Titres",
  arabic: "Arabe",
};

export function findFont(name: string) {
  return FONTS.find((f) => f.name === name);
}

function quote(name: string) {
  return `'${name.replace(/'/g, "")}'`;
}

/** CSS font-family value for a font name. */
export function fontStack(name: string) {
  const def = findFont(name);
  if (!def) return `${quote(name)}, ${SANS}`;
  if (def.cssVar) return `var(${def.cssVar}), ${def.fallback}`;
  return `${quote(def.name)}, ${def.fallback}`;
}

/** CSS font-family for a style value ("theme:display" or a font name). */
export function fontFamilyCss(value: string | undefined) {
  if (!value) return undefined;
  if (value === "theme:display") return "var(--font-display-family)";
  if (value === "theme:sans") return "var(--font-sans-family)";
  if (value === "theme:script") return "var(--font-script-family)";
  return fontStack(value);
}

export function themeFontVars(theme: Theme) {
  return {
    "--font-display-family": fontStack(theme.fonts.display),
    "--font-sans-family": fontStack(theme.fonts.sans),
    "--font-script-family": fontStack(theme.fonts.script),
  };
}

function runFonts(text: unknown, add: (name: string | undefined) => void) {
  if (Array.isArray(text)) for (const r of text) if (r && typeof r === "object") add((r as { f?: string }).f);
}

/** Google Fonts stylesheet URLs needed by the content (one per family). */
export function fontStylesheets(content: SiteContent): string[] {
  const names = new Set<string>([content.theme.fonts.display, content.theme.fonts.sans, content.theme.fonts.script]);
  const add = (name: string | undefined) => {
    if (name && !name.startsWith("theme:")) names.add(name);
  };
  add(content.header.navFontFamily);
  add(content.settings.productCard.titleFont);
  if (content.header.logo.mode === "text") add(content.header.logo.font);
  runFonts(content.header.logo.text, add);
  runFonts(content.header.topbar.text, add);
  for (const n of allNodes(content)) {
    for (const s of [n.style, n.mobile]) add(s?.fontFamily);
    runFonts(n.props.text, add);
  }
  const urls: string[] = [];
  for (const name of names) {
    const def = findFont(name);
    if (def?.google) urls.push(`https://fonts.googleapis.com/css2?family=${def.google}&display=swap`);
  }
  return urls.sort();
}
