"use client";

import { useContext, useMemo, type ReactNode } from "react";
import { Heart } from "lucide-react";
import type { Node, RichText } from "@/lib/site/types";
import { nodeClass, nodesCss } from "@/lib/site/css";
import { cssColor } from "@/lib/site/colors";
import { RichTextView, richToPlain } from "@/lib/site/richtext";
import { SiteIcon } from "@/lib/site/icons";
import { useSite } from "./SiteProvider";
import { hashKey, useRevision } from "@/lib/site/revision";
import { SmartLink, useContainerLink } from "./SmartLink";
import { Slider } from "./Slider";
import { LottiePlayer } from "./LottiePlayer";
import { ProductsBlock } from "./ProductsBlock";
import { brandsIn } from "@/lib/catalogFilters";
import { rowProducts } from "@/lib/productRows";
import { BrandsBlock } from "./BrandsBlock";
import { CatalogContext, useAllProducts } from "./CatalogContext";
import { VideoMedia } from "./VideoMedia";

/** Renders nodes plus the CSS they need. */
export function NodesWithStyles({ nodes, eagerFirst = false }: { nodes: Node[]; eagerFirst?: boolean }) {
  const { editing } = useSite();
  const css = useMemo(() => nodesCss(nodes, { edit: editing }), [nodes, editing]);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      {nodes.map((n, i) => (
        <RenderNode key={n.id} node={n} eager={eagerFirst && i === 0} />
      ))}
    </>
  );
}

export function RenderNodes({ nodes, eager }: { nodes: Node[]; eager?: boolean }) {
  return (
    <>
      {nodes.map((n) => (
        <RenderNode key={n.id} node={n} eager={eager} />
      ))}
    </>
  );
}

function useNodeAttrs(node: Node) {
  const { editing } = useSite();
  const attrs: Record<string, string | undefined> = {};
  if (editing) {
    attrs["data-node-id"] = node.id;
    attrs["data-node-type"] = node.type;
  }
  if (node.anim?.entrance && node.anim.entrance !== "none") attrs["data-anim"] = node.anim.entrance;
  return attrs;
}

function EmptyHint({ label }: { label: string }) {
  const { editing } = useSite();
  if (!editing) return null;
  return <div className="g4l-empty-hint">{label}</div>;
}

function BackgroundVideo({ node }: { node: Node }) {
  const bg = node.style?.background;
  if (!bg || bg.type !== "video" || !bg.video) return null;
  return (
    <>
      <video className="g4l-bgvideo" src={bg.video} autoPlay muted loop playsInline aria-hidden />
      {bg.overlay && <div className="g4l-bgoverlay" style={{ background: cssColor(bg.overlay) }} />}
    </>
  );
}

function Text({ text, noLinks }: { text: RichText | undefined; noLinks?: boolean }) {
  const { tokens } = useSite();
  if (noLinks && Array.isArray(text)) {
    return <RichTextView text={text.map((r) => ({ ...r, h: undefined }))} tokens={tokens} />;
  }
  return <RichTextView text={text} tokens={tokens} />;
}

export function RenderNode({ node, eager }: { node: Node; eager?: boolean }) {
  const site = useSite();
  const attrs = useNodeAttrs(node);
  const cls = nodeClass(node.id);
  const p = node.props as Record<string, unknown>;
  const containerLink = useContainerLink(node.type === "section" || node.type === "container" || node.type === "canvas" ? node.link : undefined);
  const children = node.children ?? [];
  const revision = useRevision(node.id);
  const rev = `${revision}-${hashKey(p.text ?? p.label ?? "")}`;

  switch (node.type) {
    case "section": {
      const anchor = typeof p.anchor === "string" && p.anchor ? p.anchor : undefined;
      return (
        <section id={anchor} className={cls} {...attrs} {...(containerLink ?? {})}>
          <BackgroundVideo node={node} />
          <div className="g4l-inner">
            <RenderNodes nodes={children} eager={eager} />
            {children.length === 0 && <EmptyHint label="Section vide — ajoutez des éléments" />}
          </div>
        </section>
      );
    }
    case "container":
      return (
        <div className={cls} {...attrs} {...(containerLink ?? {})}>
          <BackgroundVideo node={node} />
          <RenderNodes nodes={children} eager={eager} />
          {children.length === 0 && <EmptyHint label="Boîte vide" />}
        </div>
      );
    case "canvas":
      return (
        <div className={cls} {...attrs} {...(containerLink ?? {})}>
          <BackgroundVideo node={node} />
          <div className="g4l-canvas" data-canvas={site.editing ? node.id : undefined}>
            <RenderNodes nodes={children} eager={eager} />
            {children.length === 0 && <EmptyHint label="Composition libre — ajoutez des éléments puis déplacez-les où vous voulez" />}
          </div>
        </div>
      );
    case "slider":
      return (
        <div className={`${cls} group`} {...attrs}>
          <Slider node={node} eager={eager} />
        </div>
      );
    case "heading": {
      const level = Math.min(6, Math.max(1, Number(p.level) || 2));
      const Tag = `h${level}` as "h1";
      const text = p.text as RichText;
      if (p.decoration === "flourish") {
        return (
          <SmartLink link={node.link} className={cls} attrs={attrs}>
            <span className="g4l-fl-line" />
            <span className="g4l-fl-star">✦</span>
            <Tag className="g4l-fl-text">
              <span data-edit-text="1" key={rev}>
                <Text text={text} noLinks={!!node.link} />
              </span>
              {p.heart !== false && <Heart size={22} strokeWidth={1.5} className="g4l-fl-heart" aria-hidden />}
            </Tag>
            <span className="g4l-fl-star">✦</span>
            <span className="g4l-fl-line" />
          </SmartLink>
        );
      }
      if (p.decoration === "line") {
        return (
          <Tag className={cls} {...attrs}>
            <span className="g4l-hl-text">
              {node.link ? (
                <SmartLink link={node.link} fallback="span" style={{ color: "inherit", textDecoration: "inherit" }}>
                  <span data-edit-text="1" key={rev}>
                    <Text text={text} noLinks />
                  </span>
                </SmartLink>
              ) : (
                <span data-edit-text="1" key={rev}>
                  <Text text={text} />
                </span>
              )}
            </span>
            <span className="g4l-hl-line" aria-hidden />
          </Tag>
        );
      }
      if (node.link) {
        return (
          <Tag className={cls} {...attrs}>
            <SmartLink link={node.link} fallback="span" style={{ color: "inherit", textDecoration: "inherit" }}>
              <span data-edit-text="1" key={rev}>
                <Text text={text} noLinks />
              </span>
            </SmartLink>
          </Tag>
        );
      }
      return (
        <Tag key={rev} className={cls} {...attrs} data-edit-text="1">
          <Text text={text} />
        </Tag>
      );
    }
    case "text": {
      const text = p.text as RichText;
      if (node.link) {
        return (
          <SmartLink link={node.link} className={cls} attrs={attrs}>
            <span data-edit-text="1" key={rev}>
              <Text text={text} noLinks />
            </span>
          </SmartLink>
        );
      }
      return (
        <div key={rev} className={cls} {...attrs} data-edit-text="1">
          <Text text={text} />
        </div>
      );
    }
    case "image": {
      const src = String(p.src || "");
      const mobileSrc = String(p.mobileSrc || "");
      const alt = String(p.alt || "");
      let img: ReactNode;
      if (!src) {
        img = site.editing ? <div className="g4l-media g4l-placeholder">Choisissez une image</div> : null;
      } else if (mobileSrc) {
        img = (
          <picture>
            <source media="(max-width: 767px)" srcSet={mobileSrc} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="g4l-media" src={src} alt={alt} loading={eager ? "eager" : "lazy"} draggable={false} />
          </picture>
        );
      } else {
        // eslint-disable-next-line @next/next/no-img-element
        img = <img className="g4l-media" src={src} alt={alt} loading={eager ? "eager" : "lazy"} draggable={false} />;
      }
      if (!img) return null;
      return (
        <SmartLink link={node.link} className={cls} attrs={attrs} ariaLabel={alt || undefined}>
          {img}
        </SmartLink>
      );
    }
    case "video":
      return (
        <div className={cls} {...attrs}>
          <VideoMedia node={node} />
        </div>
      );
    case "lottie":
      return (
        <SmartLink link={node.link} className={cls} attrs={attrs}>
          <LottiePlayer
            src={String(p.src || "")}
            loop={p.loop !== false}
            speed={Number(p.speed) || 1}
            editing={site.editing}
          />
        </SmartLink>
      );
    case "button": {
      const label = String(p.label ?? "");
      const icon = String(p.icon || "");
      const iconRight = p.iconPosition === "right";
      const iconEl = icon ? <SiteIcon name={icon} size={Number(p.iconSize) || 18} strokeWidth={2} /> : null;
      return (
        <SmartLink link={node.link} className={cls} attrs={attrs} fallback="span">
          {!iconRight && iconEl}
          {label && <span data-edit-text="1" key={rev}>{label}</span>}
          {iconRight && iconEl}
        </SmartLink>
      );
    }
    case "icon":
      return (
        <SmartLink link={node.link} className={cls} attrs={attrs} fallback="span" ariaLabel={String(p.label || "") || undefined}>
          <SiteIcon
            name={String(p.icon || "heart")}
            size={Number(p.size) || 24}
            strokeWidth={Number(p.strokeWidth) || 2}
            filled={!!p.filled}
          />
        </SmartLink>
      );
    case "spacer":
      return <div className={cls} {...attrs} aria-hidden />;
    case "divider": {
      const symbol = String(p.symbol || "");
      return (
        <div className={cls} {...attrs} role="separator">
          <span className="g4l-line" />
          {symbol && (
            <>
              <span className="g4l-divider-symbol">{symbol}</span>
              <span className="g4l-line" />
            </>
          )}
        </div>
      );
    }
    case "accordion": {
      const items = Array.isArray(p.items) ? (p.items as { q: string; a: RichText }[]) : [];
      return (
        <div className={`${cls} g4l-acc`} {...attrs}>
          {items.map((it, i) => (
            <details key={i} open={site.editing && i === 0 ? true : undefined}>
              <summary>
                <span>{richToPlain(it.q, site.tokens)}</span>
                <SiteIcon name="chevron-down" size={18} className="g4l-acc-chevron" />
              </summary>
              <div className="g4l-acc-body">
                <Text text={it.a} />
              </div>
            </details>
          ))}
          {items.length === 0 && <EmptyHint label="Ajoutez des questions dans le panneau" />}
        </div>
      );
    }
    case "brands":
      return <BrandsNode node={node} cls={cls} attrs={attrs} />;
    case "products":
      return <ProductsNode node={node} cls={cls} attrs={attrs} />;
    default:
      return null;
  }
}

/** Title (children) + the brands; nothing while no brand is known. */
function BrandsNode({ node, cls, attrs }: { node: Node; cls: string; attrs: Record<string, string | undefined> }) {
  const { products } = useAllProducts();
  const { editing } = useSite();
  if (!editing && brandsIn(products).length === 0) return null;
  return (
    <div className={cls} {...attrs}>
      {(node.children ?? []).length > 0 && <RenderNodes nodes={node.children ?? []} />}
      <BrandsBlock node={node} />
    </div>
  );
}

function ProductsNode({ node, cls, attrs }: { node: Node; cls: string; attrs: Record<string, string | undefined> }) {
  const catalog = useContext(CatalogContext);
  const isCatalog = (node.props as { source?: string }).source === "catalog";
  const { products } = useAllProducts();
  const { editing } = useSite();
  let children = node.children ?? [];
  // A row with nothing to show (no sale at the moment...) disappears with its title
  if (!isCatalog && !editing && (node.props as { layout?: string }).layout === "row" && rowProducts(products, node.props).length === 0) return null;
  // The catalog title follows the selected category ("Shop All" -> "Lips").
  if (isCatalog && catalog && catalog.category !== "All") {
    let replaced = false;
    children = children.map((c) => {
      if (replaced || c.type !== "heading") return c;
      replaced = true;
      return { ...c, props: { ...c.props, text: catalog.category } };
    });
  }
  return (
    <div className={`${cls}${isCatalog ? " g4l-products-anchor" : ""}`} {...attrs} id={isCatalog ? "products" : undefined}>
      {children.length > 0 && <RenderNodes nodes={children} />}
      <ProductsBlock node={node} />
    </div>
  );
}
