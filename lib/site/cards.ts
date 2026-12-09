import type { CSSProperties } from "react";
import type { Settings } from "./types";
import { fontFamilyCss } from "./fonts";

/** Font of product names (cards and product page), from Thème → Fiches produit. */
export function productTitleStyle(card: Settings["productCard"]): CSSProperties {
  return {
    fontFamily: fontFamilyCss(card.titleFont || "theme:sans"),
    fontWeight: card.titleWeight || 700,
    textTransform: card.titleUppercase ? "uppercase" : undefined,
    letterSpacing: card.titleUppercase ? "0.04em" : undefined,
  };
}
