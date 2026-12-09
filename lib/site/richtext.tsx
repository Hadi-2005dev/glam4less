import { Fragment, type ReactNode } from "react";
import type { RichText, Run } from "./types";
import { cssColor } from "./colors";
import { fontFamilyCss } from "./fonts";
import { safeHref } from "./links";

export type Tokens = Record<string, string>;

export function toRuns(text: RichText | undefined | null): Run[] {
  if (!text) return [];
  if (typeof text === "string") return text ? [{ t: text }] : [];
  return Array.isArray(text) ? text.filter((r) => r && typeof r.t === "string") : [];
}

export function richToPlain(text: RichText | undefined | null, tokens?: Tokens): string {
  const s = toRuns(text).map((r) => r.t).join("");
  return tokens ? fillTokens(s, tokens) : s;
}

export function fillTokens(s: string, tokens: Tokens) {
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in tokens ? tokens[k] : m));
}

function withBreaks(s: string, key: string): ReactNode {
  const parts = s.split("\n");
  if (parts.length === 1) return s;
  return parts.map((p, i) => (
    <Fragment key={`${key}-${i}`}>
      {i > 0 && <br />}
      {p}
    </Fragment>
  ));
}

/** Text with {tokens} replaced; tokens are wrapped so editing can restore them. */
function tokenized(s: string, tokens: Tokens, key: string): ReactNode {
  const out: ReactNode[] = [];
  let last = 0;
  const re = /\{(\w+)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (!(m[1] in tokens)) continue;
    if (m.index > last) out.push(withBreaks(s.slice(last, m.index), `${key}-t${last}`));
    out.push(
      <span key={`${key}-k${m.index}`} data-token={m[1]}>
        {tokens[m[1]]}
      </span>
    );
    last = m.index + m[0].length;
  }
  if (last === 0) return withBreaks(s, key);
  if (last < s.length) out.push(withBreaks(s.slice(last), `${key}-t${last}`));
  return out;
}

export function RichTextView({ text, tokens }: { text: RichText | undefined | null; tokens: Tokens }) {
  const runs = toRuns(text);
  return (
    <>
      {runs.map((r, i) => {
        const key = `r${i}`;
        const content = tokenized(r.t, tokens, key);
        const style: React.CSSProperties = {};
        if (r.b) style.fontWeight = 700;
        if (r.i) style.fontStyle = "italic";
        const deco = [r.u ? "underline" : "", r.s ? "line-through" : ""].filter(Boolean).join(" ");
        if (deco) style.textDecoration = deco;
        if (r.c) style.color = cssColor(r.c);
        const fontAttrs: Record<string, string> = {};
        if (r.f) {
          style.fontFamily = fontFamilyCss(r.f);
          fontAttrs["data-f"] = r.f;
        }
        const z = typeof r.z === "number" && Number.isFinite(r.z) && r.z > 0 && r.z !== 1 ? Math.min(4, r.z) : 0;
        if (z) {
          // a bigger (or smaller) letter, centred on the capitals so the line keeps its height
          style.fontSize = `${z}em`;
          style.lineHeight = 0;
          style.verticalAlign = `${((-0.35 * (z - 1)) / z).toFixed(3)}em`;
          fontAttrs["data-z"] = String(z);
        }
        const plain = !r.b && !r.i && !deco && !r.c && !r.f && !z;
        if (r.h) {
          const href = safeHref(r.h);
          const external = /^https?:/i.test(href);
          return (
            <a
              key={key}
              {...fontAttrs}
              href={href || undefined}
              style={{ textDecoration: "underline", ...style }}
              target={external ? "_blank" : undefined}
              rel={external ? "noopener noreferrer" : undefined}
            >
              {content}
            </a>
          );
        }
        if (plain) return <Fragment key={key}>{content}</Fragment>;
        return (
          <span key={key} style={style} {...fontAttrs}>
            {content}
          </span>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------
// Browser only: turn an edited (contentEditable) element back into runs.
// ---------------------------------------------------------------------------

type Fmt = Omit<Run, "t">;

function sameFmt(a: Fmt, b: Fmt) {
  return (
    !!a.b === !!b.b &&
    !!a.i === !!b.i &&
    !!a.u === !!b.u &&
    !!a.s === !!b.s &&
    (a.c ?? "") === (b.c ?? "") &&
    (a.h ?? "") === (b.h ?? "") &&
    (a.f ?? "") === (b.f ?? "") &&
    (a.z ?? 0) === (b.z ?? 0)
  );
}

export function domToRuns(root: HTMLElement): Run[] {
  const runs: Run[] = [];
  const push = (t: string, fmt: Fmt) => {
    if (!t) return;
    const last = runs[runs.length - 1];
    if (last && sameFmt(last, fmt)) last.t += t;
    else runs.push({ t, ...Object.fromEntries(Object.entries(fmt).filter(([, v]) => v)) });
  };
  const endsWithBreak = () => {
    const last = runs[runs.length - 1];
    return !last || last.t.endsWith("\n");
  };

  const walk = (node: globalThis.Node, fmt: Fmt) => {
    if (node.nodeType === 3) {
      push((node.textContent ?? "").replace(/ /g, " ").replace(/​/g, ""), fmt);
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as HTMLElement;
    const tag = el.tagName;
    if (tag === "BR") {
      push("\n", fmt);
      return;
    }
    if (el.dataset.token) {
      push(`{${el.dataset.token}}`, fmt);
      return;
    }
    const f: Fmt = { ...fmt };
    const st = el.style;
    if (tag === "B" || tag === "STRONG" || st.fontWeight === "bold" || Number(st.fontWeight) >= 600) f.b = true;
    if (st.fontWeight === "normal" || (st.fontWeight && Number(st.fontWeight) < 600)) f.b = false;
    if (tag === "I" || tag === "EM" || st.fontStyle === "italic") f.i = true;
    if (st.fontStyle === "normal") f.i = false;
    const deco = `${st.textDecoration} ${st.textDecorationLine}`;
    if (tag === "U" || deco.includes("underline")) f.u = true;
    if (tag === "S" || tag === "STRIKE" || tag === "DEL" || deco.includes("line-through")) f.s = true;
    if (tag === "A") {
      f.h = el.getAttribute("href") ?? undefined;
      f.u = false; // links are underlined anyway
    }
    if (tag === "FONT" && el.getAttribute("color")) f.c = el.getAttribute("color") ?? undefined;
    if (st.color) f.c = st.color;
    // a letter in its own font / size (set by the site, kept while editing)
    if (el.dataset.f) f.f = el.dataset.f;
    if (el.dataset.z && Number(el.dataset.z) > 0) f.z = Number(el.dataset.z);
    const block = tag === "DIV" || tag === "P" || tag === "LI";
    if (block && !endsWithBreak()) push("\n", fmt);
    el.childNodes.forEach((c) => walk(c, f));
  };

  root.childNodes.forEach((c) => walk(c, {}));
  // trim the trailing line break browsers like to add
  const last = runs[runs.length - 1];
  if (last) {
    last.t = last.t.replace(/\n+$/, "");
    if (!last.t) runs.pop();
  }
  return runs;
}

/** Stores plain strings as strings, formatted text as runs. */
export function compactRich(runs: Run[]): RichText {
  if (runs.length === 0) return "";
  if (runs.length === 1 && Object.keys(runs[0]).length === 1) return runs[0].t;
  return runs;
}
