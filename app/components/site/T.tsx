"use client";

import { hashKey, useRevision } from "@/lib/site/revision";
import { useSite } from "./SiteProvider";

/**
 * One fixed sentence of the shop (cart, checkout, product page...). Outside
 * the editor it is plain text; inside, it can be clicked (and edited in place
 * when it has no {placeholder}).
 */
export function T({ k, vars }: { k: string; vars?: Record<string, string | number> }) {
  const { t, editing, content } = useSite();
  const target = `text:${k}`;
  const revision = useRevision(target);
  const value = t(k, vars);
  if (!editing) return <>{value}</>;
  const template = content.texts[k] ?? "";
  const inline = !/\{\w+\}/.test(template);
  return (
    <span
      key={`${revision}-${hashKey(value)}`}
      data-g4l-target={target}
      data-g4l-label="Texte de la boutique"
      data-edit-text={inline ? "1" : undefined}
      data-edit-plain="1"
    >
      {value}
    </span>
  );
}
