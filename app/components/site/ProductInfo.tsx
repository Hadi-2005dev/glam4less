"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { splitDescription } from "@/lib/productText";
import { whatsappNumber } from "@/lib/site/links";
import { BEIRUT, deliveryZones, type Product } from "../product";
import { useSite } from "./SiteProvider";
import { T } from "./T";

function Panel({ title, open, children }: { title: ReactNode; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group border-b border-foreground/10">
      <summary className="flex items-center justify-between gap-3 min-h-14 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-sm font-semibold text-foreground">
        <span>{title}</span>
        <Plus size={18} className="shrink-0 transition-transform duration-200 group-open:rotate-45" />
      </summary>
      <div className="pb-5 text-sm text-foreground/80 leading-relaxed whitespace-pre-line">{children}</div>
    </details>
  );
}

/** Description, how to use, ingredients (only when the description has them), delivery and help. */
export function ProductInfo({ product }: { product: Product }) {
  const { content, t, price } = useSite();
  const s = content.settings;
  const text = splitDescription(product.description);
  const zones = deliveryZones(s);
  const others = zones.filter((z) => z.name !== BEIRUT);
  // One line when every area outside Beirut has the same price
  const same = others.length > 0 && others.every((z) => z.fee === others[0].fee);
  const lines = same ? [zones[0], { name: t("product.outsideBeirut"), fee: others[0].fee }] : zones;
  const number = whatsappNumber(s);

  return (
    <div className="mt-6 border-t border-foreground/10">
      {text.description && (
        <Panel title={<T k="product.tabDescription" />} open>
          {text.description}
        </Panel>
      )}
      {text.howTo && <Panel title={<T k="product.tabHowTo" />}>{text.howTo}</Panel>}
      {text.ingredients && <Panel title={<T k="product.tabIngredients" />}>{text.ingredients}</Panel>}
      <Panel title={<T k="product.tabDelivery" />}>
        <ul className="space-y-1.5">
          <li><T k="product.eta" /></li>
          {lines.map((z) => (
            <li key={z.name}>
              {z.name}: {z.fee === null ? <T k="product.feeOnWhatsApp" /> : price(z.fee)}
            </li>
          ))}
          {s.freeDeliveryThreshold > 0 && (
            <li><T k="product.freeOver" vars={{ price: price(s.freeDeliveryThreshold).replace(/\.00$/, "") }} /></li>
          )}
          <li><T k="product.cod" /></li>
        </ul>
        <Link href="/shipping" className="inline-block mt-3 font-semibold text-foreground underline underline-offset-4">
          <T k="product.shippingLink" />
        </Link>
      </Panel>
      {number && (
        <Panel title={<T k="product.tabHelp" />}>
          <p><T k="product.helpText" /></p>
          <a
            href={`https://wa.me/${number}?text=${encodeURIComponent(t("product.helpMessage", { title: product.title }))}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-3 font-semibold text-foreground underline underline-offset-4"
          >
            <T k="product.helpButton" />
          </a>
        </Panel>
      )}
    </div>
  );
}
