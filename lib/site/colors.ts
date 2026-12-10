import type { Color, ThemeColorKey } from "./types";

export const THEME_COLOR_LABELS: { key: ThemeColorKey; label: string; hint: string }[] = [
  { key: "primary", label: "Couleur principale", hint: "Boutons, prix, liens" },
  { key: "primaryForeground", label: "Texte sur la couleur principale", hint: "Texte des boutons" },
  { key: "background", label: "Fond du site", hint: "Couleur de fond générale" },
  { key: "foreground", label: "Texte", hint: "Couleur du texte principal" },
  { key: "mutedForeground", label: "Texte secondaire", hint: "Petits textes, descriptions" },
  { key: "glamTopbar", label: "Barre d'annonce", hint: "Bandeau tout en haut" },
  { key: "glamHeader", label: "En-tête", hint: "Fond du logo et du menu" },
  { key: "glamSection", label: "Fond de l'accueil", hint: "Derrière les sections de l'accueil" },
  { key: "glamInk", label: "Titres décoratifs", hint: "Titres manuscrits, menu" },
  { key: "glamAccent", label: "Accent", hint: "Petites étoiles, survols" },
  { key: "glamLine", label: "Lignes décoratives", hint: "Traits autour des titres" },
  { key: "card", label: "Cartes", hint: "Fond des fiches produit" },
  { key: "cardForeground", label: "Texte des cartes", hint: "" },
  { key: "secondary", label: "Fond secondaire", hint: "Encadrés, champs de saisie" },
  { key: "secondaryForeground", label: "Texte sur fond secondaire", hint: "" },
  { key: "muted", label: "Fond discret", hint: "Éléments désactivés" },
  { key: "accent", label: "Rose doux", hint: "Détails" },
  { key: "accentForeground", label: "Texte sur rose doux", hint: "" },
  { key: "border", label: "Bordures", hint: "Traits fins, séparateurs" },
  { key: "destructive", label: "Erreurs", hint: "Messages d'erreur" },
];

export function themeVarName(key: ThemeColorKey) {
  return `--${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
}

/**
 * Converts a stored color to CSS. Theme colors with transparency are stored
 * as "var(--primary)/10" (10% opacity).
 */
export function cssColor(value: Color | undefined): string | undefined {
  if (!value) return undefined;
  const m = /^(var\(--[\w-]+\))\/(\d{1,3})$/.exec(value.trim());
  if (m) return `color-mix(in srgb, ${m[1]} ${m[2]}%, transparent)`;
  return value;
}

/** Splits a stored color into base + opacity (0-100) for the color picker. */
export function splitColor(value: Color | undefined): { base: string; alpha: number } {
  if (!value) return { base: "", alpha: 100 };
  const v = value.trim();
  let m = /^(var\(--[\w-]+\))(?:\/(\d{1,3}))?$/.exec(v);
  if (m) return { base: m[1], alpha: m[2] ? Number(m[2]) : 100 };
  m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(v);
  if (m) return { base: `#${m[1].toLowerCase()}`, alpha: m[2] ? Math.round((parseInt(m[2], 16) / 255) * 100) : 100 };
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v);
  if (m) return { base: `#${m[1]}${m[1]}${m[2]}${m[2]}${m[3]}${m[3]}`.toLowerCase(), alpha: 100 };
  m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(v);
  if (m) {
    const hex = [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("");
    let alpha = 100;
    if (m[4]) alpha = m[4].endsWith("%") ? parseFloat(m[4]) : Math.round(parseFloat(m[4]) * 100);
    return { base: `#${hex}`, alpha };
  }
  if (v === "transparent") return { base: "#ffffff", alpha: 0 };
  return { base: v, alpha: 100 };
}

export function joinColor(base: string, alpha: number): Color {
  const a = Math.max(0, Math.min(100, Math.round(alpha)));
  if (base.startsWith("var(")) return a >= 100 ? base : `${base}/${a}`;
  if (/^#[0-9a-f]{6}$/i.test(base)) {
    if (a >= 100) return base.toLowerCase();
    return `${base.toLowerCase()}${Math.round((a / 100) * 255).toString(16).padStart(2, "0")}`;
  }
  return base;
}
