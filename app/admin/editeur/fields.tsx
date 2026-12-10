"use client";

// Small form controls of the editor (French UI, touch friendly).
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronRight, Link2, Link2Off, Minus, Plus, RotateCcw, Search, X } from "lucide-react";
import type { Background, Color, LinkTarget, SiteContent, Spacing } from "@/lib/site/types";
import { THEME_COLOR_LABELS, cssColor, joinColor, splitColor, themeVarName } from "@/lib/site/colors";
import { FONTS, FONT_CATEGORY_LABELS, fontStack, type FontCategory } from "@/lib/site/fonts";
import { ICON_CHOICES, SiteIcon } from "@/lib/site/icons";
import { LINK_TYPE_LABELS } from "@/lib/site/links";
import { pageKeys } from "@/lib/site/tree";
import { useEditor } from "./context";

// ---------------------------------------------------------------------------
// Layout helpers
// ---------------------------------------------------------------------------

export function Group({
  title,
  children,
  defaultOpen = true,
  right,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  right?: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-b border-zinc-100 last:border-b-0">
      <div className="flex items-center gap-2 px-4">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex-1 flex items-center gap-1.5 py-3 text-left text-[13px] font-semibold text-zinc-800"
        >
          {open ? <ChevronDown size={15} className="text-zinc-400" /> : <ChevronRight size={15} className="text-zinc-400" />}
          {title}
        </button>
        {right}
      </div>
      {open && <div className="px-4 pb-4 space-y-3">{children}</div>}
    </section>
  );
}

export function Field({
  label,
  children,
  hint,
  onReset,
  badge,
  inline = false,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  onReset?: () => void;
  badge?: string;
  inline?: boolean;
}) {
  return (
    <div className={inline ? "flex items-center justify-between gap-3" : ""}>
      <div className={`flex items-center gap-1.5 ${inline ? "min-w-0" : "mb-1.5"}`}>
        <span className="text-xs font-medium text-zinc-600 truncate">{label}</span>
        {badge && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-100 text-sky-700">{badge}</span>}
        {onReset && (
          <button type="button" onClick={onReset} title="Revenir à la valeur d'origine" className="ml-auto text-zinc-400 hover:text-rose-600 p-0.5">
            <RotateCcw size={12} />
          </button>
        )}
      </div>
      <div className={inline ? "shrink-0" : ""}>{children}</div>
      {hint && <p className="mt-1 text-[11px] leading-snug text-zinc-400">{hint}</p>}
    </div>
  );
}

const inputCls =
  "w-full h-9 px-3 rounded-lg border border-zinc-200 bg-white text-sm text-zinc-800 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 placeholder:text-zinc-400";

export function TextInput({
  value,
  onChange,
  placeholder,
  multiline = false,
  rows = 3,
  type = "text",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  type?: string;
}) {
  if (multiline) {
    return (
      <textarea
        value={value}
        rows={rows}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls} h-auto py-2 resize-y leading-snug`}
      />
    );
  }
  return <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls} />;
}

export function NumberInput({
  value,
  onChange,
  min = 0,
  max = 2000,
  step = 1,
  unit,
  slider = true,
  placeholder,
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  slider?: boolean;
  placeholder?: string;
}) {
  const [text, setText] = useState(value === undefined ? "" : String(value));
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    setShown(value);
    setText(value === undefined ? "" : String(value));
  }
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n / step) * step));
  const commit = (raw: string) => {
    if (raw.trim() === "") return onChange(undefined);
    const n = Number(raw.replace(",", "."));
    if (!Number.isNaN(n)) onChange(clamp(n));
  };
  const nudge = (d: number) => onChange(clamp((value ?? (min > 0 ? min : 0)) + d * step));
  const sliderMax = Math.min(max, 1000);
  return (
    <div className="flex items-center gap-2">
      {slider && (
        <input
          type="range"
          min={min}
          max={sliderMax}
          step={step}
          value={Math.min(value ?? min, sliderMax)}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 min-w-0 accent-rose-600 h-6"
        />
      )}
      <div className={`flex items-center h-9 rounded-lg border border-zinc-200 bg-white ${slider ? "w-[104px]" : "w-full"} shrink-0`}>
        <button type="button" onClick={() => nudge(-1)} className="w-7 h-full flex items-center justify-center text-zinc-400 hover:text-zinc-700">
          <Minus size={12} />
        </button>
        <input
          inputMode="decimal"
          value={text}
          placeholder={placeholder ?? "auto"}
          onChange={(e) => setText(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit((e.target as HTMLInputElement).value);
          }}
          className="w-full min-w-0 text-center text-sm bg-transparent outline-none text-zinc-800 placeholder:text-zinc-300"
        />
        {unit && <span className="text-[11px] text-zinc-400 pr-1">{unit}</span>}
        <button type="button" onClick={() => nudge(1)} className="w-7 h-full flex items-center justify-center text-zinc-400 hover:text-zinc-700">
          <Plus size={12} />
        </button>
      </div>
    </div>
  );
}

export function Select<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T | undefined;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="relative">
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value as T)} className={`${inputCls} appearance-none pr-8`}>
        {value === undefined && <option value="">—</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T | undefined;
  onChange: (v: T) => void;
  options: { value: T; label?: string; icon?: ReactNode; title?: string }[];
}) {
  return (
    <div className="flex p-0.5 rounded-lg bg-zinc-100 gap-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.title ?? o.label}
          onClick={() => onChange(o.value)}
          className={`flex-1 min-w-0 h-8 px-1.5 rounded-md text-xs font-medium flex items-center justify-center gap-1 transition-colors ${
            value === o.value ? "bg-white text-rose-700 shadow-sm" : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          {o.icon}
          {o.label && <span className="truncate">{o.label}</span>}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer select-none min-h-9">
      {label && <span className="text-[13px] text-zinc-700">{label}</span>}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${checked ? "bg-rose-600" : "bg-zinc-300"}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-4" : ""}`} />
      </button>
    </label>
  );
}

// ---------------------------------------------------------------------------
// Popover (rendered in a portal so it is never clipped by a scrolling panel)
// ---------------------------------------------------------------------------

export function Popover({
  anchor,
  open,
  onClose,
  children,
  width = 280,
}: {
  anchor: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  width?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; maxH: number } | null>(null);
  useEffect(() => {
    if (!open || !anchor) return;
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const left = Math.max(8, Math.min(r.left, vw - width - 8));
      const below = vh - r.bottom - 12;
      const above = r.top - 12;
      if (below >= 320 || below >= above) setPos({ top: r.bottom + 6, left, maxH: Math.max(200, below) });
      else setPos({ top: Math.max(8, r.top - 6 - Math.min(480, above)), left, maxH: Math.min(480, above) });
    };
    place();
    const onDown = (e: PointerEvent) => {
      if (ref.current?.contains(e.target as globalThis.Node) || anchor.contains(e.target as globalThis.Node)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", place);
    };
  }, [open, anchor, onClose, width]);
  if (!open || !pos || typeof document === "undefined") return null;
  return createPortal(
    <div
      ref={ref}
      className="fixed z-[200] bg-white rounded-xl shadow-2xl border border-zinc-200 overflow-auto"
      style={{ top: pos.top, left: pos.left, width, maxHeight: pos.maxH }}
    >
      {children}
    </div>,
    document.body
  );
}

// ---------------------------------------------------------------------------
// Color
// ---------------------------------------------------------------------------

const PALETTE = [
  "#ffffff", "#f8f4f2", "#e9e1dc", "#b9aaa3", "#6f5f58", "#2a1520", "#000000",
  "#fde2e8", "#f9c0d3", "#f0afc0", "#e88faf", "#c84b6e", "#be4572", "#8f2f52",
  "#fbe7d8", "#f6c9a8", "#e9a77a", "#c9855c", "#a8653e", "#d4af37", "#b08d57",
  "#ede4fb", "#d4c2f5", "#b39ddb", "#8e6cc9", "#e3f4ee", "#a8dcc6", "#5fb79a",
  "#e3eefb", "#a9c9ef", "#5f93d6", "#fff4cc", "#ffe082", "#ffb74d", "#ef5350",
];

function swatchStyle(color: Color | undefined) {
  const css = cssColor(color);
  return {
    backgroundImage: `linear-gradient(${css ?? "transparent"}, ${css ?? "transparent"}), repeating-conic-gradient(#e4e4e7 0% 25%, #fff 0% 50%)`,
    backgroundSize: "auto, 10px 10px",
  };
}

export function ColorInput({
  value,
  onChange,
  allowNone = true,
  placeholder = "Par défaut",
  noTheme = false,
}: {
  value: Color | undefined;
  onChange: (v: Color | undefined) => void;
  allowNone?: boolean;
  placeholder?: string;
  /** Hides the theme swatches (used to edit the theme colors themselves). */
  noTheme?: boolean;
}) {
  const { content } = useEditor();
  const [open, setOpen] = useState(false);
  const [btn, setBtn] = useState<HTMLButtonElement | null>(null);
  const { base, alpha } = splitColor(value);
  const themeLabel = base.startsWith("var(")
    ? THEME_COLOR_LABELS.find((c) => themeVarName(c.key) === base.slice(4, -1))?.label
    : undefined;
  const hexForPicker = (() => {
    if (/^#[0-9a-f]{6}$/i.test(base)) return base;
    if (base.startsWith("var(")) {
      const key = THEME_COLOR_LABELS.find((c) => themeVarName(c.key) === base.slice(4, -1))?.key;
      const v = key ? content.theme.colors[key] : "";
      const s = splitColor(v);
      if (/^#[0-9a-f]{6}$/i.test(s.base)) return s.base;
    }
    return "#c84b6e";
  })();
  const label = !value ? placeholder : value === "transparent" ? "Transparent" : themeLabel ? `${themeLabel}${alpha < 100 ? ` · ${alpha}%` : ""}` : `${base}${alpha < 100 ? ` · ${alpha}%` : ""}`;

  return (
    <>
      <button
        ref={setBtn}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full h-9 pl-1.5 pr-2 rounded-lg border border-zinc-200 bg-white flex items-center gap-2 text-left hover:border-zinc-300"
      >
        <span className="w-6 h-6 rounded-md border border-black/10 shrink-0" style={swatchStyle(value)} />
        <span className={`text-sm truncate ${value ? "text-zinc-800" : "text-zinc-400"}`}>{label}</span>
      </button>
      <Popover anchor={btn} open={open} onClose={() => setOpen(false)} width={288}>
        <div className="p-3 space-y-3">
          {!noTheme && <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400 mb-1.5">Couleurs du thème</p>
            <div className="grid grid-cols-8 gap-1.5">
              {THEME_COLOR_LABELS.map((c) => {
                const v = `var(${themeVarName(c.key)})`;
                return (
                  <button
                    key={c.key}
                    type="button"
                    title={c.label}
                    onClick={() => onChange(joinColor(v, alpha))}
                    className={`w-7 h-7 rounded-md border ${base === v ? "ring-2 ring-rose-500 border-white" : "border-black/10"}`}
                    style={{ background: content.theme.colors[c.key] }}
                  />
                );
              })}
            </div>
          </div>}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400 mb-1.5">Palette</p>
            <div className="grid grid-cols-7 gap-1.5">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  title={c}
                  onClick={() => onChange(joinColor(c, alpha))}
                  className={`w-8 h-8 rounded-md border ${base === c ? "ring-2 ring-rose-500 border-white" : "border-black/10"}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="relative w-9 h-9 rounded-lg border border-zinc-200 overflow-hidden shrink-0 cursor-pointer" title="Choisir n'importe quelle couleur">
              <span className="absolute inset-0" style={{ background: "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)" }} />
              <input type="color" value={hexForPicker} onChange={(e) => onChange(joinColor(e.target.value, alpha))} className="absolute inset-0 opacity-0 cursor-pointer" />
            </label>
            <input
              value={base.startsWith("var(") ? "" : base}
              placeholder="#c84b6e"
              onChange={(e) => {
                const v = e.target.value.trim();
                if (/^#[0-9a-f]{6}$/i.test(v)) onChange(joinColor(v, alpha));
              }}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-zinc-600">Opacité</span>
              <span className="text-xs text-zinc-500">{alpha}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={alpha}
              onChange={(e) => onChange(joinColor(base || "#000000", Number(e.target.value)))}
              className="w-full accent-rose-600"
            />
          </div>
          <div className="flex gap-2">
            {allowNone && (
              <button type="button" onClick={() => onChange("transparent")} className="flex-1 h-8 rounded-lg border border-zinc-200 text-xs text-zinc-600 hover:bg-zinc-50">
                Transparent
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onChange(undefined);
                setOpen(false);
              }}
              className="flex-1 h-8 rounded-lg border border-zinc-200 text-xs text-zinc-600 hover:bg-zinc-50"
            >
              Par défaut
            </button>
          </div>
        </div>
      </Popover>
    </>
  );
}

// ---------------------------------------------------------------------------
// Spacing / size
// ---------------------------------------------------------------------------

export function SpacingInput({ value, onChange, max = 400 }: { value: Spacing | undefined; onChange: (v: Spacing | undefined) => void; max?: number }) {
  const v = value ?? {};
  const same = v.top === v.right && v.top === v.bottom && v.top === v.left;
  const [linked, setLinked] = useState(same);
  const set = (side: keyof Spacing, n: number | undefined) => {
    const next: Spacing = linked ? { top: n, right: n, bottom: n, left: n } : { ...v, [side]: n };
    const empty = Object.values(next).every((x) => x === undefined);
    onChange(empty ? undefined : next);
  };
  const sides: { key: keyof Spacing; label: string }[] = [
    { key: "top", label: "Haut" },
    { key: "right", label: "Droite" },
    { key: "bottom", label: "Bas" },
    { key: "left", label: "Gauche" },
  ];
  return (
    <div className="flex items-start gap-2">
      <div className={`flex-1 grid ${linked ? "grid-cols-1" : "grid-cols-2"} gap-2`}>
        {(linked ? sides.slice(0, 1) : sides).map((s) => (
          <div key={s.key}>
            {!linked && <span className="block text-[10px] text-zinc-400 mb-0.5">{s.label}</span>}
            <NumberInput value={v[s.key]} onChange={(n) => set(s.key, n)} max={max} slider={linked} unit="px" placeholder="0" />
          </div>
        ))}
      </div>
      <button
        type="button"
        title={linked ? "Régler chaque côté séparément" : "Même valeur partout"}
        onClick={() => setLinked((l) => !l)}
        className={`w-9 h-9 shrink-0 rounded-lg border flex items-center justify-center ${linked ? "border-rose-200 bg-rose-50 text-rose-600" : "border-zinc-200 text-zinc-400"} ${linked ? "" : "mt-4"}`}
      >
        {linked ? <Link2 size={15} /> : <Link2Off size={15} />}
      </button>
    </div>
  );
}

/** "auto" | "100%" | "320px" */
export function SizeInput({ value, onChange, allowAuto = true }: { value: string | undefined; onChange: (v: string | undefined) => void; allowAuto?: boolean }) {
  const m = /^(-?[\d.]+)(px|%|vh|vw)$/.exec(value ?? "");
  const unit = value === "auto" || !value ? "auto" : m ? m[2] : "px";
  const num = m ? Number(m[1]) : undefined;
  const units = [
    ...(allowAuto ? [{ value: "auto", label: "Auto" }] : []),
    { value: "px", label: "px" },
    { value: "%", label: "%" },
    { value: "vh", label: "écran" },
  ];
  return (
    <div className="flex gap-2">
      <div className="flex-1">
        {unit === "auto" ? (
          <div className="h-9 px-3 rounded-lg border border-dashed border-zinc-200 text-sm text-zinc-400 flex items-center">Automatique</div>
        ) : (
          <NumberInput
            value={num}
            onChange={(n) => onChange(n === undefined ? undefined : `${n}${unit}`)}
            max={unit === "px" ? 2400 : 100}
            slider={false}
          />
        )}
      </div>
      <div className="w-[92px]">
        <Select
          value={unit}
          onChange={(u) => {
            if (u === "auto") return onChange(undefined);
            const n = num ?? (u === "px" ? 300 : 100);
            onChange(`${u === "px" ? n : Math.min(100, n)}${u}`);
          }}
          options={units}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Fonts
// ---------------------------------------------------------------------------

let fontsInjected = false;
function injectAllFonts() {
  if (fontsInjected || typeof document === "undefined") return;
  fontsInjected = true;
  const families = FONTS.filter((f) => f.google).map((f) => `family=${f.google!.split(":")[0]}`);
  for (let i = 0; i < families.length; i += 12) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${families.slice(i, i + 12).join("&")}&display=swap`;
    document.head.appendChild(link);
  }
}

export function FontSelect({ value, onChange, allowTheme = true }: { value: string | undefined; onChange: (v: string | undefined) => void; allowTheme?: boolean }) {
  const { content } = useEditor();
  const [open, setOpen] = useState(false);
  const [btn, setBtn] = useState<HTMLButtonElement | null>(null);
  const themeFonts = [
    { value: "theme:display", label: `Titres du thème (${content.theme.fonts.display})`, family: content.theme.fonts.display },
    { value: "theme:sans", label: `Texte du thème (${content.theme.fonts.sans})`, family: content.theme.fonts.sans },
    { value: "theme:script", label: `Manuscrite du thème (${content.theme.fonts.script})`, family: content.theme.fonts.script },
  ];
  const current = themeFonts.find((f) => f.value === value);
  const family = current?.family ?? value;
  const groups = useMemo(() => {
    const out: Record<string, typeof FONTS> = {};
    for (const f of FONTS) (out[f.category] ??= []).push(f);
    return out;
  }, []);
  return (
    <>
      <button
        ref={setBtn}
        type="button"
        onClick={() => {
          injectAllFonts();
          setOpen((o) => !o);
        }}
        className="w-full h-9 px-3 rounded-lg border border-zinc-200 bg-white flex items-center justify-between gap-2 text-left hover:border-zinc-300"
      >
        <span className={`truncate text-[15px] ${value ? "text-zinc-800" : "text-zinc-400"}`} style={family ? { fontFamily: fontStack(family) } : undefined}>
          {current ? current.label : value || "Par défaut"}
        </span>
        <ChevronDown size={14} className="text-zinc-400 shrink-0" />
      </button>
      <Popover anchor={btn} open={open} onClose={() => setOpen(false)} width={300}>
        <div className="py-1">
          <button type="button" onClick={() => { onChange(undefined); setOpen(false); }} className="w-full px-3 py-2 text-left text-sm text-zinc-500 hover:bg-zinc-50">
            Par défaut
          </button>
          {allowTheme &&
            themeFonts.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => { onChange(f.value); setOpen(false); }}
                className={`w-full px-3 py-2 text-left hover:bg-rose-50 ${value === f.value ? "bg-rose-50 text-rose-700" : "text-zinc-800"}`}
              >
                <span className="block text-[11px] text-zinc-400">{f.label.split(" (")[0]}</span>
                <span className="text-lg" style={{ fontFamily: fontStack(f.family) }}>{f.family}</span>
              </button>
            ))}
          {(Object.keys(groups) as FontCategory[]).map((cat) => (
            <div key={cat}>
              <p className="px-3 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">{FONT_CATEGORY_LABELS[cat]}</p>
              {groups[cat].map((f) => (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => { onChange(f.name); setOpen(false); }}
                  className={`w-full px-3 py-1.5 text-left text-lg hover:bg-rose-50 ${value === f.name ? "bg-rose-50 text-rose-700" : "text-zinc-800"}`}
                  style={{ fontFamily: fontStack(f.name) }}
                >
                  {f.name}
                </button>
              ))}
            </div>
          ))}
        </div>
      </Popover>
    </>
  );
}

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------

export function IconSelect({ value, onChange, allowNone = false }: { value: string | undefined; onChange: (v: string) => void; allowNone?: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [btn, setBtn] = useState<HTMLButtonElement | null>(null);
  const list = ICON_CHOICES.filter((i) => !q || i.label.toLowerCase().includes(q.toLowerCase()) || i.name.includes(q.toLowerCase()));
  const label = ICON_CHOICES.find((i) => i.name === value)?.label;
  return (
    <>
      <button
        ref={setBtn}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 bg-white flex items-center gap-2 text-left hover:border-zinc-300"
      >
        <span className="w-6 h-6 rounded-md bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
          {value ? <SiteIcon name={value} size={15} /> : <X size={13} />}
        </span>
        <span className={`text-sm truncate ${value ? "text-zinc-800" : "text-zinc-400"}`}>{label ?? (value || "Aucune icône")}</span>
      </button>
      <Popover anchor={btn} open={open} onClose={() => setOpen(false)} width={300}>
        <div className="p-2 sticky top-0 bg-white border-b border-zinc-100">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher (cœur, étoile…)" className={`${inputCls} pl-8`} autoFocus />
          </div>
        </div>
        <div className="p-2 grid grid-cols-6 gap-1">
          {allowNone && (
            <button type="button" title="Aucune" onClick={() => { onChange(""); setOpen(false); }} className="h-11 rounded-lg flex items-center justify-center text-zinc-400 hover:bg-zinc-100">
              <X size={16} />
            </button>
          )}
          {list.map((i) => (
            <button
              key={i.name}
              type="button"
              title={i.label}
              onClick={() => { onChange(i.name); setOpen(false); }}
              className={`h-11 rounded-lg flex items-center justify-center hover:bg-rose-50 ${value === i.name ? "bg-rose-100 text-rose-700" : "text-zinc-700"}`}
            >
              <SiteIcon name={i.name} size={20} />
            </button>
          ))}
        </div>
      </Popover>
    </>
  );
}

// ---------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------

export function LinkInput({ value, onChange, content }: { value: LinkTarget | undefined; onChange: (v: LinkTarget | undefined) => void; content: SiteContent }) {
  const link = value ?? { type: "none" as const };
  const set = (patch: Partial<LinkTarget>) => {
    const next = { ...link, ...patch } as LinkTarget;
    onChange(next.type === "none" ? undefined : next);
  };
  return (
    <div className="space-y-2">
      <Select value={link.type} onChange={(t) => set({ type: t, value: t === link.type ? link.value : undefined })} options={LINK_TYPE_LABELS} />
      {link.type === "page" && (
        <Select
          value={link.value || "home"}
          onChange={(v) => set({ value: v })}
          options={pageKeys(content).map((k) => ({ value: k, label: content.pages[k].title || k }))}
        />
      )}
      {link.type === "category" && (
        <Select
          value={link.value || "All"}
          onChange={(v) => set({ value: v })}
          options={[{ value: "All", label: "Toutes" }, ...content.settings.categories.map((c) => ({ value: c, label: c }))]}
        />
      )}
      {link.type === "url" && <TextInput value={link.value ?? ""} onChange={(v) => set({ value: v })} placeholder="https://…" />}
      {link.type === "product" && <TextInput value={link.value ?? ""} onChange={(v) => set({ value: v })} placeholder="Identifiant du produit (voir l'adresse de sa page)" />}
      {link.type === "phone" && <TextInput value={link.value ?? ""} onChange={(v) => set({ value: v })} placeholder="+961 70 123 456" type="tel" />}
      {link.type === "email" && <TextInput value={link.value ?? ""} onChange={(v) => set({ value: v })} placeholder="contact@…" type="email" />}
      {link.type === "whatsapp" && (
        <TextInput value={link.value ?? ""} onChange={(v) => set({ value: v })} placeholder="Message pré-rempli (facultatif)" />
      )}
      {(link.type === "instagram" || link.type === "tiktok" || link.type === "facebook") && (
        <p className="text-[11px] text-zinc-500">
          L&apos;adresse du compte se règle dans Réglages → Réseaux sociaux
          {!(link.type === "instagram" ? content.settings.instagramUrl : link.type === "tiktok" ? content.settings.tiktokUrl : content.settings.facebookUrl) && (
            <strong className="text-amber-700"> (pas encore renseignée : le lien ne marche pas encore)</strong>
          )}
          .
        </p>
      )}
      {link.type !== "none" && link.type !== "products" && link.type !== "category" && link.type !== "page" && (
        <Toggle checked={link.newTab ?? (link.type === "url" || link.type === "whatsapp" || link.type === "instagram" || link.type === "tiktok" || link.type === "facebook")} onChange={(v) => set({ newTab: v })} label="Ouvrir dans un nouvel onglet" />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Media
// ---------------------------------------------------------------------------

export function MediaInput({
  value,
  onChange,
  kind,
  removable = true,
}: {
  value: string | undefined;
  onChange: (v: string) => void;
  kind: "image" | "video" | "lottie" | "audio";
  removable?: boolean;
}) {
  const { openMedia } = useEditor();
  const label = kind === "image" ? "une image" : kind === "video" ? "une vidéo" : kind === "audio" ? "un son" : "une animation";
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => openMedia(kind, onChange)}
        className="w-full rounded-xl border-2 border-dashed border-zinc-200 hover:border-rose-300 bg-zinc-50 overflow-hidden flex items-center justify-center text-sm text-zinc-500 min-h-24"
      >
        {value ? (
          kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="w-full max-h-44 object-contain bg-[repeating-conic-gradient(#f4f4f5_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]" />
          ) : kind === "video" ? (
            <span className="p-4 break-all text-xs">🎬 {value.split("/").pop()}</span>
          ) : kind === "audio" ? (
            <span className="p-4 break-all text-xs">🎵 {value.split("/").pop()?.replace(/^\d+-/, "")}</span>
          ) : (
            <span className="p-4 break-all text-xs">✨ {value.split("/").pop()}</span>
          )
        ) : (
          <span className="p-4">+ Choisir {label}</span>
        )}
      </button>
      <div className="flex gap-2">
        <button type="button" onClick={() => openMedia(kind, onChange)} className="flex-1 h-9 rounded-lg bg-rose-600 text-white text-sm font-medium hover:bg-rose-700">
          {value ? "Changer" : "Choisir"}
        </button>
        {removable && value && (
          <button type="button" onClick={() => onChange("")} className="h-9 px-3 rounded-lg border border-zinc-200 text-sm text-zinc-600 hover:bg-zinc-50">
            Retirer
          </button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Background
// ---------------------------------------------------------------------------

export function BackgroundInput({ value, onChange }: { value: Background | undefined; onChange: (v: Background | undefined) => void }) {
  const bg: Background = value ?? { type: "none" };
  const set = (patch: Partial<Background>) => {
    const next = { ...bg, ...patch };
    onChange(next.type === "none" ? undefined : next);
  };
  return (
    <div className="space-y-3">
      <Segmented
        value={bg.type}
        onChange={(t) => set({ type: t })}
        options={[
          { value: "none", label: "Aucun" },
          { value: "color", label: "Couleur" },
          { value: "gradient", label: "Dégradé" },
          { value: "image", label: "Image" },
          { value: "video", label: "Vidéo" },
        ]}
      />
      {bg.type === "color" && <ColorInput value={bg.color} onChange={(c) => set({ color: c })} />}
      {bg.type === "gradient" && (
        <>
          <div className="h-10 rounded-lg border border-zinc-200" style={{ background: `linear-gradient(${bg.angle ?? 135}deg, ${cssColor(bg.from) ?? "#fff"}, ${bg.via ? `${cssColor(bg.via)}, ` : ""}${cssColor(bg.to) ?? "#000"})` }} />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Début">
              <ColorInput value={bg.from} onChange={(c) => set({ from: c })} allowNone={false} />
            </Field>
            <Field label="Fin">
              <ColorInput value={bg.to} onChange={(c) => set({ to: c })} allowNone={false} />
            </Field>
          </div>
          <Field label="Couleur du milieu (facultatif)">
            <ColorInput value={bg.via} onChange={(c) => set({ via: c })} placeholder="Aucune" />
          </Field>
          <Toggle checked={!!bg.radial} onChange={(v) => set({ radial: v })} label="Dégradé rond (depuis le centre)" />
          {!bg.radial && (
            <Field label="Direction">
              <NumberInput value={bg.angle ?? 135} onChange={(n) => set({ angle: n ?? 135 })} max={360} unit="°" />
            </Field>
          )}
        </>
      )}
      {bg.type === "image" && (
        <>
          <MediaInput kind="image" value={bg.image} onChange={(v) => set({ image: v })} removable={false} />
          <Field label="Taille">
            <Segmented
              value={bg.size ?? "cover"}
              onChange={(v) => set({ size: v })}
              options={[
                { value: "cover", label: "Remplir" },
                { value: "contain", label: "Entière" },
                { value: "auto", label: "Motif" },
              ]}
            />
          </Field>
          <Field label="Position">
            <Select
              value={bg.position ?? "center"}
              onChange={(v) => set({ position: v })}
              options={[
                { value: "center", label: "Centre" },
                { value: "top", label: "Haut" },
                { value: "bottom", label: "Bas" },
                { value: "left", label: "Gauche" },
                { value: "right", label: "Droite" },
              ]}
            />
          </Field>
          <Toggle checked={!!bg.repeat} onChange={(v) => set({ repeat: v })} label="Répéter l'image" />
          <Toggle checked={!!bg.fixed} onChange={(v) => set({ fixed: v })} label="Effet parallaxe (l'image reste fixe)" />
          <Field label="Voile de couleur par-dessus" hint="Pour rendre le texte plus lisible sur la photo">
            <ColorInput value={bg.overlay} onChange={(c) => set({ overlay: c })} placeholder="Aucun" />
          </Field>
        </>
      )}
      {bg.type === "video" && (
        <>
          <MediaInput kind="video" value={bg.video} onChange={(v) => set({ video: v })} removable={false} />
          <Field label="Voile de couleur par-dessus">
            <ColorInput value={bg.overlay} onChange={(c) => set({ overlay: c })} placeholder="Aucun" />
          </Field>
        </>
      )}
    </div>
  );
}

export { inputCls };
