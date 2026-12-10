// Turns node styles into CSS. Every node gets a class "n-<id>"; desktop styles
// are the base and mobile overrides go in a (max-width: 767px) media query.
import type { Background, Node, Spacing, StyleProps, Theme } from "./types";
import { cssColor, themeVarName } from "./colors";
import { fontFamilyCss, themeFontVars } from "./fonts";

export const MOBILE_MAX = 767;
export const CANVAS_DESIGN_WIDTH = 1200;
export const CANVAS_MOBILE_DESIGN_WIDTH = 390;

type Decls = Record<string, string | undefined>;
export type CssCtx = { edit: boolean; inCanvas: boolean; canvasMobile?: boolean };

const SHADOWS: Record<string, string> = {
  none: "none",
  sm: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
  md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
  lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
  xl: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
  glow: "0 0 28px color-mix(in srgb, var(--primary) 45%, transparent)",
  inner: "inset 0 2px 6px rgb(0 0 0 / 0.12)",
};

const TEXT_SHADOWS: Record<string, string> = {
  none: "none",
  soft: "0 1px 2px rgb(0 0 0 / 0.25)",
  strong: "0 2px 8px rgb(0 0 0 / 0.55)",
  glow: "0 0 14px color-mix(in srgb, var(--primary) 75%, transparent)",
  outline: "-1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff, 1px 1px 0 #fff",
};

const JUSTIFY: Record<string, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between",
  around: "space-around",
  evenly: "space-evenly",
};
const ALIGN: Record<string, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  stretch: "stretch",
  baseline: "baseline",
};

function num(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n);
}

function px(n: number | undefined, scale: boolean) {
  if (!num(n)) return undefined;
  return scale ? `calc(var(--u) * ${n})` : `${n}px`;
}

/** Lengths stored as strings ("320px", "50%", "auto", "60vh"). */
function len(v: string | undefined, scale: boolean) {
  if (!v) return undefined;
  const t = v.trim();
  const m = /^(-?[\d.]+)px$/.exec(t);
  if (m && scale) return `calc(var(--u) * ${m[1]})`;
  if (/^-?[\d.]+$/.test(t)) return scale ? `calc(var(--u) * ${t})` : `${t}px`;
  return t;
}

function spacing(prefix: "padding" | "margin", s: Spacing | undefined, scale: boolean, d: Decls) {
  if (!s) return;
  if (num(s.top)) d[`${prefix}-top`] = px(s.top, scale);
  if (num(s.right)) d[`${prefix}-right`] = px(s.right, scale);
  if (num(s.bottom)) d[`${prefix}-bottom`] = px(s.bottom, scale);
  if (num(s.left)) d[`${prefix}-left`] = px(s.left, scale);
}

function cssUrl(u: string) {
  return `url("${u.replace(/["\\\n]/g, "")}")`;
}

export function backgroundDecls(bg: Background | undefined, d: Decls) {
  if (!bg) return;
  const overlay = cssColor(bg.overlay);
  const overlayLayer = overlay ? `linear-gradient(${overlay}, ${overlay})` : "";
  switch (bg.type) {
    case "none":
      d["background-color"] = "transparent";
      d["background-image"] = "none";
      break;
    case "color":
      d["background-color"] = cssColor(bg.color) ?? "transparent";
      d["background-image"] = "none";
      break;
    case "gradient": {
      const stops = [cssColor(bg.from) ?? "#ffffff", bg.via ? cssColor(bg.via) : null, cssColor(bg.to) ?? "#000000"]
        .filter(Boolean)
        .join(", ");
      d["background-color"] = "transparent";
      d["background-image"] = bg.radial
        ? `radial-gradient(circle at center, ${stops})`
        : `linear-gradient(${num(bg.angle) ? bg.angle : 180}deg, ${stops})`;
      break;
    }
    case "image":
      d["background-color"] = cssColor(bg.color) ?? "transparent";
      d["background-image"] = bg.image ? [overlayLayer, cssUrl(bg.image)].filter(Boolean).join(", ") : overlayLayer || "none";
      d["background-size"] = bg.size ?? "cover";
      d["background-position"] = bg.position ?? "center";
      d["background-repeat"] = bg.repeat ? "repeat" : "no-repeat";
      d["background-attachment"] = bg.fixed ? "fixed" : "scroll";
      break;
    case "video":
      // the <video> element is rendered by the component; keep a color behind it
      d["background-color"] = cssColor(bg.color) ?? "#000000";
      d["background-image"] = "none";
      break;
  }
}

function typography(s: StyleProps, scale: boolean, d: Decls) {
  if (s.fontFamily) d["font-family"] = fontFamilyCss(s.fontFamily);
  if (num(s.fontSize)) d["font-size"] = px(s.fontSize, scale);
  if (num(s.fontWeight)) d["font-weight"] = String(s.fontWeight);
  if (s.italic !== undefined) d["font-style"] = s.italic ? "italic" : "normal";
  if (s.underline !== undefined) d["text-decoration"] = s.underline ? "underline" : "none";
  if (s.transform) d["text-transform"] = s.transform;
  if (num(s.letterSpacing)) d["letter-spacing"] = px(s.letterSpacing, scale);
  if (num(s.lineHeight)) d["line-height"] = String(s.lineHeight);
  if (s.color) d.color = cssColor(s.color);
  if (s.textAlign) d["text-align"] = s.textAlign;
  if (s.textShadow) d["text-shadow"] = TEXT_SHADOWS[s.textShadow] ?? "none";
  if (s.whiteSpace) d["white-space"] = s.whiteSpace;
}

function border(s: StyleProps, scale: boolean, d: Decls) {
  if (num(s.borderWidth) || s.borderColor || s.borderStyle) {
    const w = px(s.borderWidth ?? 1, scale);
    const value = `${w} ${s.borderStyle ?? "solid"} ${cssColor(s.borderColor) ?? "currentColor"}`;
    const sides = s.borderSides ?? "all";
    d.border = "none";
    const set = (side: string) => (d[`border-${side}`] = value);
    if (sides === "all") d.border = value;
    else if (sides === "y") (set("top"), set("bottom"));
    else if (sides === "x") (set("left"), set("right"));
    else set(sides);
    if (s.borderWidth === 0) d.border = "none";
  }
  if (num(s.radius)) d["border-radius"] = s.radius >= 999 ? "9999px" : px(s.radius, scale);
}

function placement(s: StyleProps, d: Decls) {
  switch (s.align) {
    case "start":
      d["margin-right"] = "auto";
      break;
    case "center":
      d["margin-left"] = "auto";
      d["margin-right"] = "auto";
      break;
    case "end":
      d["margin-left"] = "auto";
      break;
    case "stretch":
      d["align-self"] = "stretch";
      d.width = d.width ?? "100%";
      break;
  }
}

function transforms(s: StyleProps, scale: boolean, d: Decls) {
  if (num(s.offsetX) || num(s.offsetY)) {
    d.translate = `${px(s.offsetX ?? 0, scale)} ${px(s.offsetY ?? 0, scale)}`;
  }
  if (num(s.rotate) && s.rotate !== 0) d.rotate = `${s.rotate}deg`;
  if (num(s.zIndex)) {
    d["z-index"] = String(s.zIndex);
    d.position = d.position ?? "relative";
  }
  if (num(s.opacity)) d.opacity = String(Math.max(0, Math.min(100, s.opacity)) / 100);
  if (num(s.blur) && s.blur > 0) {
    d["backdrop-filter"] = `blur(${s.blur}px)`;
    d["-webkit-backdrop-filter"] = `blur(${s.blur}px)`;
  }
}

function boxDecls(s: StyleProps, scale: boolean, d: Decls) {
  spacing("padding", s.padding, scale, d);
  spacing("margin", s.margin, scale, d);
  if (s.width) d.width = len(s.width, scale);
  if (s.maxWidth) d["max-width"] = len(s.maxWidth, scale);
  if (s.grow !== undefined) {
    // no min-width:0 here: the element never gets narrower than its longest word
    d.flex = s.grow ? "1 1 0%" : "0 1 auto";
  }
  if (s.height) d.height = len(s.height, scale);
  if (s.minHeight) d["min-height"] = len(s.minHeight, scale);
  backgroundDecls(s.background, d);
  border(s, scale, d);
  if (s.shadow) d["box-shadow"] = SHADOWS[s.shadow] ?? "none";
  transforms(s, scale, d);
  placement(s, d);
}

function layoutDecls(s: StyleProps, scale: boolean, d: Decls) {
  if (num(s.columns) && s.columns > 0) {
    d.display = "grid";
    d["grid-template-columns"] = `repeat(${Math.round(s.columns)}, minmax(0, 1fr))`;
    if (s.alignItems) d["align-items"] = ALIGN[s.alignItems];
    if (s.justify) d["justify-content"] = JUSTIFY[s.justify];
  } else {
    d.display = "flex";
    d["flex-direction"] = s.direction ?? "column";
    d["flex-wrap"] = s.wrap ? "wrap" : "nowrap";
    if (s.alignItems) d["align-items"] = ALIGN[s.alignItems];
    if (s.justify) d["justify-content"] = JUSTIFY[s.justify];
  }
  if (num(s.gap)) d.gap = px(s.gap, scale);
}

function mediaFilter(s: StyleProps) {
  const parts: string[] = [];
  if (num(s.grayscale) && s.grayscale > 0) parts.push(`grayscale(${s.grayscale}%)`);
  if (num(s.brightness) && s.brightness !== 100) parts.push(`brightness(${s.brightness}%)`);
  if (num(s.contrast) && s.contrast !== 100) parts.push(`contrast(${s.contrast}%)`);
  if (num(s.saturate) && s.saturate !== 100) parts.push(`saturate(${s.saturate}%)`);
  if (num(s.sepia) && s.sepia > 0) parts.push(`sepia(${s.sepia}%)`);
  if (num(s.hueRotate) && s.hueRotate !== 0) parts.push(`hue-rotate(${s.hueRotate}deg)`);
  if (num(s.blurImage) && s.blurImage > 0) parts.push(`blur(${s.blurImage}px)`);
  return parts.length ? parts.join(" ") : "none";
}

function aspect(v: string | undefined) {
  if (!v || v === "auto") return undefined;
  return v.replace(":", "/");
}

// ---------------------------------------------------------------------------

type RuleSet = Record<string, Decls>; // selector suffix -> declarations

function hiddenDecls(s: StyleProps, natural: string, ctx: CssCtx, d: Decls) {
  if (s.hidden) {
    if (ctx.edit) {
      d.display = natural;
      d.opacity = "0.35";
      d.outline = "2px dashed rgba(190, 69, 114, 0.6)";
    } else {
      d.display = "none";
    }
  } else {
    d.display = d.display ?? natural;
  }
}

function rules(node: Node, s: StyleProps, ctx: CssCtx, bp: "desktop" | "mobile"): RuleSet {
  const scale = ctx.inCanvas;
  const root: Decls = {};
  const out: RuleSet = { "": root };
  const p = node.props as Record<string, unknown>;

  switch (node.type) {
    case "section": {
      typography(s, scale, root);
      boxDecls(s, scale, root);
      hiddenDecls(s, "block", ctx, root);
      root.position = root.position ?? "relative";
      const inner: Decls = {};
      layoutDecls(s, scale, inner);
      const cw = Number(p.contentWidth) || 0;
      inner["max-width"] = cw > 0 ? `${cw}px` : "none";
      inner["margin-left"] = "auto";
      inner["margin-right"] = "auto";
      inner.width = "100%";
      inner.position = "relative";
      out[" > .g4l-inner"] = inner;
      break;
    }
    case "container": {
      typography(s, scale, root);
      boxDecls(s, scale, root);
      layoutDecls(s, scale, root);
      hiddenDecls(s, root.display ?? "flex", ctx, root);
      root.position = root.position ?? "relative";
      root["min-width"] = "0";
      break;
    }
    case "canvas": {
      typography(s, false, root);
      boxDecls(s, false, root);
      hiddenDecls(s, "block", ctx, root);
      root.position = root.position ?? "relative";
      const area: Decls = {};
      // Without a separate mobile layout the composition is simply scaled down.
      const separate = bp === "mobile" && !!p.mobileLayout;
      const w = separate ? CANVAS_MOBILE_DESIGN_WIDTH : CANVAS_DESIGN_WIDTH;
      const h = separate ? Number(p.mobileHeight) || 640 : Number(p.height) || 500;
      area["aspect-ratio"] = `${w} / ${Math.round(h)}`;
      area["--u"] = `calc(100cqw / ${w})`;
      const mw = Number(p.maxWidth) || 0;
      area["max-width"] = mw > 0 ? `${mw}px` : "none";
      out[" > .g4l-canvas"] = area;
      break;
    }
    case "slider": {
      boxDecls(s, scale, root);
      hiddenDecls(s, "block", ctx, root);
      root.position = "relative";
      root.overflow = "hidden";
      const ratio = bp === "mobile" ? aspect(String(p.mobileRatio || "")) ?? aspect(String(p.ratio || "")) : aspect(String(p.ratio || ""));
      if (ratio) root["aspect-ratio"] = ratio;
      if (!ratio && !s.height) root.height = "420px";
      break;
    }
    case "image":
    case "video":
    case "lottie": {
      boxDecls(s, scale, root);
      hiddenDecls(s, "block", ctx, root);
      root.overflow = "hidden";
      root.position = root.position ?? "relative";
      const ar = aspect(s.aspectRatio);
      if (ar) root["aspect-ratio"] = ar;
      const media: Decls = {
        display: "block",
        width: "100%",
        height: ar || s.height || ctx.inCanvas ? "100%" : "auto",
        "object-fit": s.objectFit ?? "cover",
        "object-position": s.objectPosition ?? "center",
        filter: mediaFilter(s),
      };
      if (node.type === "lottie") delete media["object-fit"];
      out[" .g4l-media"] = media;
      break;
    }
    case "button": {
      const variant = String(p.variant || "solid");
      const base: Decls = {
        display: "inline-flex",
        "align-items": "center",
        "justify-content": "center",
        gap: px(8, scale),
        "text-decoration": "none",
        cursor: "pointer",
        transition: "background-color .2s, color .2s, border-color .2s, translate .25s, scale .25s, box-shadow .25s, filter .25s",
        width: "fit-content",
        "line-height": "1.25",
      };
      if (variant === "solid" && bp === "desktop") {
        base["background-color"] = "var(--primary)";
        base.color = "var(--primary-foreground)";
        base["border-radius"] = "var(--btn-radius, 9999px)";
        base["padding-top"] = px(12, scale);
        base["padding-bottom"] = px(12, scale);
        base["padding-left"] = px(24, scale);
        base["padding-right"] = px(24, scale);
        base["font-weight"] = "600";
      } else if (variant === "outline" && bp === "desktop") {
        base.border = `${px(2, scale)} solid currentColor`;
        base.color = "var(--primary)";
        base["border-radius"] = "var(--btn-radius, 9999px)";
        base["padding-top"] = px(10, scale);
        base["padding-bottom"] = px(10, scale);
        base["padding-left"] = px(22, scale);
        base["padding-right"] = px(22, scale);
        base["font-weight"] = "600";
      } else if (variant === "ghost" && bp === "desktop") {
        base["padding-top"] = px(8, scale);
        base["padding-bottom"] = px(8, scale);
        base["padding-left"] = px(12, scale);
        base["padding-right"] = px(12, scale);
      }
      if (bp === "desktop") Object.assign(root, base);
      typography(s, scale, root);
      boxDecls(s, scale, root);
      if (num(s.gap)) root.gap = px(s.gap, scale);
      hiddenDecls(s, "inline-flex", ctx, root);
      const hover: Decls = {};
      if (p.hoverBg) hover["background-color"] = cssColor(String(p.hoverBg));
      if (p.hoverColor) hover.color = cssColor(String(p.hoverColor));
      if (p.hoverBorder) hover["border-color"] = cssColor(String(p.hoverBorder));
      if (Object.keys(hover).length) out[":hover"] = hover;
      if (num(p.iconSize)) {
        out[" svg"] = { width: px(p.iconSize, scale), height: px(p.iconSize, scale), "flex-shrink": "0" };
      }
      break;
    }
    case "icon": {
      typography(s, scale, root);
      boxDecls(s, scale, root);
      hiddenDecls(s, "inline-flex", ctx, root);
      root["align-items"] = "center";
      root["justify-content"] = "center";
      root["flex-shrink"] = "0";
      if (!s.width) root.width = "fit-content";
      const size = Number(p.size) || 24;
      out[" svg"] = { width: px(size, scale), height: px(size, scale) };
      break;
    }
    case "spacer": {
      boxDecls(s, scale, root);
      hiddenDecls(s, "block", ctx, root);
      if (!s.height) root.height = px(40, scale);
      if (ctx.edit) root.outline = "1px dashed rgba(190, 69, 114, 0.35)";
      break;
    }
    case "divider": {
      typography(s, scale, root);
      boxDecls(s, scale, root);
      hiddenDecls(s, "flex", ctx, root);
      root["align-items"] = "center";
      root["justify-content"] = "center";
      root.gap = px(12, scale);
      if (!s.width) root.width = "100%";
      const line: Decls = {
        flex: "1",
        "border-top-width": px(Number(p.thickness) || 1, scale),
        "border-top-style": String(p.lineStyle || "solid"),
        "border-top-color": cssColor(String(p.lineColor || "")) ?? "var(--border)",
        height: "0",
      };
      out[" > .g4l-line"] = line;
      break;
    }
    case "heading":
    case "text": {
      boxDecls(s, scale, root);
      const deco = node.type === "heading" ? String(p.decoration || "none") : "none";
      if (deco === "flourish") {
        hiddenDecls(s, "flex", ctx, root);
        // The side lines need room: take the full width even inside a centered column.
        if (!s.width && bp === "desktop") root.width = "100%";
        root["align-items"] = "center";
        root["justify-content"] = s.textAlign === "left" ? "flex-start" : s.textAlign === "right" ? "flex-end" : "center";
        root.gap = px(bp === "mobile" ? 8 : 16, scale);
        const text: Decls = { display: "flex", "align-items": "center", gap: px(8, scale), margin: "0" };
        typography(s, scale, text);
        out[" > .g4l-fl-text"] = text;
        out[" > .g4l-fl-star"] = { "font-size": px(bp === "mobile" ? 12 : 16, scale), color: cssColor(String(p.starColor || "")) ?? "var(--glam-accent)" };
        out[" > .g4l-fl-line"] = {
          height: "1px",
          flex: "1",
          "max-width": px(260, scale),
          background: cssColor(String(p.lineColor || "")) ?? "color-mix(in srgb, var(--glam-line) 50%, transparent)",
        };
      } else if (deco === "line") {
        typography(s, scale, root);
        hiddenDecls(s, "flex", ctx, root);
        root["align-items"] = "center";
        root.gap = px(num(p.lineGap) ? p.lineGap : bp === "mobile" ? 14 : 28, scale);
        // the text keeps its width and only wraps when the line has no room left
        out[" > .g4l-hl-text"] = { flex: "0 1 auto" };
        out[" > .g4l-hl-line"] = {
          flex: "1",
          "min-width": px(24, scale),
          height: "0",
          "border-top": `${px(Number(p.lineThickness) || 1, scale)} solid ${cssColor(String(p.lineColor || "")) ?? "var(--glam-line)"}`,
        };
      } else {
        typography(s, scale, root);
        hiddenDecls(s, "block", ctx, root);
      }
      if (ctx.inCanvas) root["overflow-wrap"] = "break-word";
      break;
    }
    case "accordion": {
      typography(s, scale, root);
      boxDecls(s, scale, root);
      hiddenDecls(s, "block", ctx, root);
      break;
    }
    case "products": {
      typography(s, scale, root);
      boxDecls(s, scale, root);
      hiddenDecls(s, "block", ctx, root);
      if (bp === "desktop") {
        const cd = Math.max(1, Math.round(Number(p.columnsDesktop) || 4));
        out[" .g4l-grid"] = {
          display: "grid",
          gap: px(num(p.gap) ? p.gap : 12, scale),
          "grid-template-columns": `repeat(${cd}, minmax(0, 1fr))`,
        };
      }
      break;
    }
    default: {
      typography(s, scale, root);
      boxDecls(s, scale, root);
      hiddenDecls(s, "block", ctx, root);
    }
  }

  // free composition children are positioned absolutely
  if (ctx.inCanvas) {
    const pos = bp === "mobile" && ctx.canvasMobile ? node.mpos ?? node.pos : node.pos;
    if (pos) {
      root.position = "absolute";
      root.left = `${pos.x}%`;
      root.top = `${pos.y}%`;
      root.width = `${pos.w}%`;
      root.height = num(pos.h) ? `${pos.h}%` : root.height;
      root.margin = "0";
      delete root["margin-left"];
      delete root["margin-right"];
      delete root["margin-top"];
      delete root["margin-bottom"];
      root["max-width"] = "none";
    }
  }

  // Big one-line texts (banner title, slogan…) shrink a little on tablets so
  // they never run off the screen; full size again from 1180px wide.
  if (bp === "desktop" && !scale && s.whiteSpace === "nowrap" && root["font-size"]) {
    if (num(s.fontSize) && s.fontSize >= 20) root["font-size"] = fluid(s.fontSize);
    if (num(s.letterSpacing) && s.letterSpacing >= 2) root["letter-spacing"] = fluid(s.letterSpacing);
  }

  return out;
}

function fluid(n: number) {
  const r = (v: number) => Math.round(v * 100) / 100;
  return `clamp(${r(n * 0.6)}px, ${r((n / 1180) * 100)}vw, ${n}px)`;
}

function animationDecls(node: Node, out: RuleSet) {
  const a = node.anim;
  if (!a) return;
  const entrance = a.entrance && a.entrance !== "none" ? a.entrance : null;
  const loop = a.loop && a.loop !== "none" ? a.loop : null;
  const dur = num(a.duration) ? a.duration : 800;
  const delay = num(a.delay) ? a.delay : 0;
  const loopDur = num(a.loopDuration) ? a.loopDuration : 3;
  const loopTiming = loop === "spin" ? "linear" : "ease-in-out";
  const loopAnim = loop && loop !== "shine" ? `g4l-loop-${loop} ${loopDur}s ${loopTiming} ${entrance ? dur + delay : 0}ms infinite` : "";
  const entranceAnim = entrance ? `g4l-in-${entrance} ${dur}ms cubic-bezier(.2,.7,.2,1) ${delay}ms backwards` : "";
  if (entrance) {
    out[".anim-in"] = { animation: [entranceAnim, loopAnim].filter(Boolean).join(", ") };
  } else if (loopAnim) {
    out[""] = { ...out[""], animation: loopAnim };
  }
  if (loop === "swing") out[""] = { ...out[""], "transform-origin": "top center" };
  if (loop === "shine") {
    out[""] = { ...out[""], position: out[""]?.position ?? "relative", overflow: "hidden" };
    out["::after"] = {
      content: '""',
      position: "absolute",
      inset: "0",
      background: "linear-gradient(110deg, transparent 30%, rgba(255,255,255,.55) 50%, transparent 70%)",
      animation: `g4l-shine ${loopDur}s ease-in-out infinite`,
      "pointer-events": "none",
    };
  }
}

function hoverDecls(node: Node, s: StyleProps, out: RuleSet) {
  const h = node.anim?.hover;
  if (!h || h === "none") return;
  const root = out[""];
  root.transition = root.transition ?? "translate .3s ease, scale .3s ease, rotate .3s ease, box-shadow .3s ease, filter .3s ease";
  const ox = s.offsetX ?? 0;
  const oy = s.offsetY ?? 0;
  const hover: Decls = { ...(out[":hover"] ?? {}) };
  if (h === "lift" || h === "lift-zoom") {
    hover.translate = `${ox}px ${oy - 4}px`;
    hover["box-shadow"] = SHADOWS.xl;
  }
  if (h === "grow") hover.scale = "1.05";
  if (h === "shrink") hover.scale = "0.95";
  if (h === "tilt") hover.rotate = `${(s.rotate ?? 0) + 3}deg`;
  if (h === "glow") hover["box-shadow"] = SHADOWS.glow;
  if (h === "brighten") hover.filter = "brightness(1.1)";
  out[":hover"] = hover;
  if (h === "zoom" || h === "lift-zoom") {
    out[" .g4l-media"] = { ...(out[" .g4l-media"] ?? {}), transition: "scale .5s ease" };
    out[":hover .g4l-media"] = { scale: "1.05" };
  }
}

function serialize(cls: string, set: RuleSet) {
  let css = "";
  for (const [suffix, decls] of Object.entries(set)) {
    const body = Object.entries(decls)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => `${k}:${v}`)
      .join(";");
    if (body) css += `.${cls}${suffix}{${body}}`;
  }
  return css;
}

function diff(base: RuleSet, next: RuleSet): RuleSet {
  const out: RuleSet = {};
  for (const [suffix, decls] of Object.entries(next)) {
    const b = base[suffix] ?? {};
    const changed: Decls = {};
    for (const [k, v] of Object.entries(decls)) if (v !== b[k]) changed[k] = v;
    // properties present on desktop but gone on mobile keep the desktop value
    if (Object.keys(changed).length) out[suffix] = changed;
  }
  return out;
}

/** Rules outside the two editor breakpoints (product grid on tablets / small phones). */
function extraCss(n: Node, cls: string) {
  if (n.type !== "products") return "";
  const p = n.props as { columnsDesktop?: number; columnsMobile?: number };
  const cd = Math.max(1, Math.round(Number(p.columnsDesktop) || 4));
  const cm = Math.max(1, Math.round(Number(p.columnsMobile) || 2));
  return (
    `@media (max-width:1023px){.${cls} .g4l-grid{grid-template-columns:repeat(${Math.min(4, cd)}, minmax(0, 1fr))}}` +
    `@media (max-width:767px){.${cls} .g4l-grid{grid-template-columns:repeat(${Math.min(3, cd)}, minmax(0, 1fr))}}` +
    `@media (max-width:639px){.${cls} .g4l-grid{grid-template-columns:repeat(${cm}, minmax(0, 1fr))}}`
  );
}

export function nodeClass(id: string) {
  return `n-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

/** CSS for a list of nodes and all their descendants. */
export function nodesCss(nodes: Node[], ctx: { edit: boolean }): string {
  let desktop = "";
  let mobile = "";
  const visit = (n: Node, inCanvas: boolean, canvasMobile: boolean) => {
    const c: CssCtx = { edit: ctx.edit, inCanvas, canvasMobile };
    const cls = nodeClass(n.id);
    const s = n.style ?? {};
    const d = rules(n, s, c, "desktop");
    hoverDecls(n, s, d);
    animationDecls(n, d);
    desktop += serialize(cls, d) + extraCss(n, cls);
    if (n.mobile && Object.keys(n.mobile).length) {
      const merged: StyleProps = { ...s, ...n.mobile };
      const m = rules(n, merged, c, "mobile");
      hoverDecls(n, merged, m);
      animationDecls(n, m);
      mobile += serialize(cls, diff(d, m));
    } else if (n.type === "canvas" || n.type === "slider" || n.type === "heading" || (inCanvas && canvasMobile)) {
      // breakpoint-dependent pieces even without explicit mobile styles
      const m = rules(n, s, c, "mobile");
      hoverDecls(n, s, m);
      animationDecls(n, m);
      mobile += serialize(cls, diff(d, m));
    }
    const isCanvas = n.type === "canvas";
    n.children?.forEach((ch) => visit(ch, isCanvas, isCanvas && !!(n.props as { mobileLayout?: boolean }).mobileLayout));
  };
  nodes.forEach((n) => visit(n, false, false));
  return mobile ? `${desktop}@media (max-width:${MOBILE_MAX}px){${mobile}}` : desktop;
}

/** :root variables for the theme (colors, fonts, radius). */
export function themeCss(theme: Theme): string {
  const vars: string[] = [];
  for (const [key, value] of Object.entries(theme.colors)) {
    const css = cssColor(value);
    if (css) vars.push(`${themeVarName(key as keyof Theme["colors"])}:${css}`);
  }
  for (const [k, v] of Object.entries(themeFontVars(theme))) vars.push(`${k}:${v}`);
  vars.push(`--radius:${num(theme.radius) ? theme.radius : 16}px`);
  const br = num(theme.buttonRadius) ? theme.buttonRadius : 999;
  vars.push(`--btn-radius:${br >= 999 ? "9999px" : `${br}px`}`);
  const base = num(theme.baseFontSize) && theme.baseFontSize !== 16 ? `html{font-size:${theme.baseFontSize}px}` : "";
  return `:root{${vars.join(";")}}${base}`;
}
