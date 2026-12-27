"use client";

// Panels for everything that is not a block of a page: theme, header & menu,
// shop texts, settings and history.
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import type { Color, EditTarget, HeaderConfig, LinkTarget, NavChild, NavItem, Settings, SiteContent, Theme, ThemeColorKey } from "@/lib/site/types";
import { DEFAULT_HEADER, DEFAULT_SETTINGS, DEFAULT_THEME, LEGACY_THEME_COLORS, defaultContent } from "@/lib/site/defaults";
import { THEME_COLOR_LABELS } from "@/lib/site/colors";
import { TEXT_DEFS, TEXT_GROUPS, type TextDef } from "@/lib/site/texts";
import { richToPlain } from "@/lib/site/richtext";
import { normalizeContent } from "@/lib/site/normalize";
import { fontStack } from "@/lib/site/fonts";
import { newId } from "@/lib/site/tree";
import { createClient } from "@/lib/supabase/client";
import { useEditor } from "./context";
import { ColorInput, Field, FontSelect, Group, IconSelect, LinkInput, MediaInput, NumberInput, Segmented, Select, TextInput, Toggle, inputCls } from "./fields";

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function useSetters() {
  const ed = useEditor();
  return {
    ed,
    theme: (patch: Partial<Theme>, key?: string) => ed.update((c) => ({ ...c, theme: { ...c.theme, ...patch } }), key),
    header: (patch: Partial<HeaderConfig>, key?: string) => ed.update((c) => ({ ...c, header: { ...c.header, ...patch } }), key),
    topbar: (patch: Partial<HeaderConfig["topbar"]>, key?: string) =>
      ed.update((c) => ({ ...c, header: { ...c.header, topbar: { ...c.header.topbar, ...patch } } }), key),
    logo: (patch: Partial<HeaderConfig["logo"]>, key?: string) =>
      ed.update((c) => ({ ...c, header: { ...c.header, logo: { ...c.header.logo, ...patch } } }), key),
    drawer: (patch: Partial<HeaderConfig["drawer"]>, key?: string) =>
      ed.update((c) => ({ ...c, header: { ...c.header, drawer: { ...c.header.drawer, ...patch } } }), key),
    simple: (patch: Partial<HeaderConfig["simple"]>, key?: string) =>
      ed.update((c) => ({ ...c, header: { ...c.header, simple: { ...c.header.simple, ...patch } } }), key),
    settings: (patch: Partial<Settings>, key?: string) => ed.update((c) => ({ ...c, settings: { ...c.settings, ...patch } }), key),
    card: (patch: Partial<Settings["productCard"]>, key?: string) =>
      ed.update((c) => ({ ...c, settings: { ...c.settings, productCard: { ...c.settings.productCard, ...patch } } }), key),
  };
}

function SmallBtn({ title, onClick, children, danger = false, disabled = false }: { title: string; onClick: () => void; children: React.ReactNode; danger?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 disabled:opacity-30 ${
        danger ? "text-zinc-400 hover:text-red-600 hover:bg-red-50" : "text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100"
      }`}
    >
      {children}
    </button>
  );
}

function moveIn<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const to = index + dir;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

function fold(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

type PaletteBase = { primary: string; background: string; foreground: string; header: string; topbar: string; section: string; ink: string; accent: string; line: string };

function palette(p: PaletteBase): Theme["colors"] {
  return {
    background: p.background,
    foreground: p.foreground,
    card: "#ffffff",
    cardForeground: p.foreground,
    primary: p.primary,
    primaryForeground: "#ffffff",
    secondary: mix(p.primary, "#ffffff", 0.88),
    secondaryForeground: p.foreground,
    muted: mix(p.primary, "#ffffff", 0.84),
    mutedForeground: mix(mix(p.foreground, p.primary, 0.3), "#ffffff", 0.3),
    accent: mix(p.primary, "#ffffff", 0.55),
    accentForeground: p.foreground,
    border: `rgba(${hexToRgb(p.primary).join(", ")}, 0.13)`,
    destructive: "#d4183d",
    glamTopbar: p.topbar,
    glamHeader: p.header,
    glamSection: p.section,
    glamInk: p.ink,
    glamAccent: p.accent,
    glamLine: p.line,
  };
}

const PALETTES: { name: string; colors: Theme["colors"] }[] = [
  { name: "Glam boutique (actuel)", colors: DEFAULT_THEME.colors },
  { name: "Rose Glam (1re version)", colors: LEGACY_THEME_COLORS },
  {
    name: "Nude doré",
    colors: palette({ primary: "#b08850", background: "#fbf7f1", foreground: "#2e2117", header: "#f1e4d3", topbar: "#dcc29c", section: "#f5ebdd", ink: "#3b2a1a", accent: "#a07a3f", line: "#b89a72" }),
  },
  {
    name: "Lavande",
    colors: palette({ primary: "#8a63c9", background: "#f9f6fe", foreground: "#231536", header: "#e6dcf7", topbar: "#c9b3ef", section: "#efe8fa", ink: "#2a1845", accent: "#7b4fc0", line: "#9d86c4" }),
  },
  {
    name: "Pêche",
    colors: palette({ primary: "#e07a5f", background: "#fff8f4", foreground: "#3a1d12", header: "#ffd9c7", topbar: "#f6b39b", section: "#ffe8dc", ink: "#3d1a0e", accent: "#d0603f", line: "#b9775f" }),
  },
  {
    name: "Bordeaux",
    colors: palette({ primary: "#8e1f3d", background: "#fdf6f7", foreground: "#2b0c15", header: "#f2d4dc", topbar: "#d98ba0", section: "#f7e3e8", ink: "#3a0a17", accent: "#a3264a", line: "#8c4a5c" }),
  },
  {
    name: "Menthe",
    colors: palette({ primary: "#3f9b84", background: "#f4fbf8", foreground: "#12302a", header: "#cdeee3", topbar: "#9fd9c6", section: "#e2f5ee", ink: "#0f3a2f", accent: "#2f8a73", line: "#5e9c8a" }),
  },
  {
    name: "Bleu poudré",
    colors: palette({ primary: "#4a78b5", background: "#f6f9fd", foreground: "#14243a", header: "#d9e6f6", topbar: "#aac6ea", section: "#e7eff9", ink: "#102542", accent: "#3d6aa8", line: "#7c95b8" }),
  },
  {
    name: "Noir & blanc chic",
    colors: palette({ primary: "#1a1a1a", background: "#ffffff", foreground: "#141414", header: "#ffffff", topbar: "#ece6df", section: "#f6f3ef", ink: "#141414", accent: "#b08a5b", line: "#9a9a9a" }),
  },
];

const FONT_PAIRS: { name: string; fonts: Theme["fonts"] }[] = [
  { name: "Boutique (actuel)", fonts: DEFAULT_THEME.fonts },
  { name: "Élégant (1re version)", fonts: { display: "Playfair Display", sans: "DM Sans", script: "Great Vibes" } },
  { name: "Luxe", fonts: { display: "Cormorant Garamond", sans: "Montserrat", script: "Parisienne" } },
  { name: "Moderne", fonts: { display: "DM Serif Display", sans: "Poppins", script: "Dancing Script" } },
  { name: "Doux", fonts: { display: "Lora", sans: "Nunito", script: "Allura" } },
  { name: "Chic minimal", fonts: { display: "Italiana", sans: "Jost", script: "Pinyon Script" } },
  { name: "Classique", fonts: { display: "Libre Baskerville", sans: "Lato", script: "Alex Brush" } },
  { name: "Pétillant", fonts: { display: "Abril Fatface", sans: "Quicksand", script: "Pacifico" } },
];

const MAIN_COLORS = 11;

const WEIGHT_LABELS: Record<number, string> = {
  300: "Fin",
  400: "Normal",
  500: "Moyen",
  600: "Demi-gras",
  700: "Gras",
  800: "Très gras",
};

const RATIO_CHOICES = [
  { value: "1/1", label: "Carré" },
  { value: "4/5", label: "Portrait 4:5" },
  { value: "3/4", label: "Portrait 3:4" },
  { value: "2/3", label: "Portrait 2:3" },
  { value: "4/3", label: "Paysage 4:3" },
];

export function ThemePanel() {
  const set = useSetters();
  const { ed } = set;
  const th = ed.content.theme;
  const card = ed.content.settings.productCard;
  const sameColors = (a: Theme["colors"]) => (Object.keys(a) as ThemeColorKey[]).every((k) => a[k] === th.colors[k]);
  const setColor = (k: ThemeColorKey, v: Color | undefined) =>
    ed.update((c) => ({ ...c, theme: { ...c.theme, colors: { ...c.theme.colors, [k]: v || DEFAULT_THEME.colors[k] } } }), `theme:color:${k}`);

  // Google fonts used by the pairs (for their previews)
  useEffect(() => {
    const names = Array.from(new Set(FONT_PAIRS.flatMap((p) => [p.fonts.display, p.fonts.script])));
    const id = "g4l-editor-font-pairs";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${names.map((n) => `family=${n.replace(/ /g, "+")}`).join("&")}&display=swap`;
    document.head.appendChild(link);
  }, []);

  return (
    <div className="h-full overflow-y-auto">
      <Group title="Palettes toutes prêtes">
        <p className="text-[11px] text-zinc-500 -mt-1">Un clic change toutes les couleurs du site d&apos;un coup. Vous pouvez ensuite retoucher chaque couleur.</p>
        <div className="grid grid-cols-2 gap-2">
          {PALETTES.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => set.theme({ colors: { ...p.colors } }, "theme:palette")}
              className={`rounded-xl border p-2 text-left hover:border-rose-300 ${sameColors(p.colors) ? "border-rose-400 ring-2 ring-rose-100" : "border-zinc-200"}`}
            >
              <span className="flex h-7 rounded-md overflow-hidden border border-black/5">
                {(["glamTopbar", "glamHeader", "glamSection", "primary", "glamInk"] as ThemeColorKey[]).map((k) => (
                  <span key={k} className="flex-1" style={{ background: p.colors[k] }} />
                ))}
              </span>
              <span className="block mt-1.5 text-[12px] font-medium text-zinc-700 truncate">{p.name}</span>
            </button>
          ))}
        </div>
      </Group>

      <Group title="Couleurs du site">
        {THEME_COLOR_LABELS.slice(0, MAIN_COLORS).map((c) => (
          <Field
            key={c.key}
            label={c.label}
            hint={c.hint || undefined}
            onReset={th.colors[c.key] !== DEFAULT_THEME.colors[c.key] ? () => setColor(c.key, undefined) : undefined}
          >
            <ColorInput value={th.colors[c.key]} onChange={(v) => setColor(c.key, v)} noTheme allowNone={false} placeholder="Couleur d'origine" />
          </Field>
        ))}
      </Group>
      <Group title="Autres couleurs" defaultOpen={false}>
        {THEME_COLOR_LABELS.slice(MAIN_COLORS).map((c) => (
          <Field
            key={c.key}
            label={c.label}
            hint={c.hint || undefined}
            onReset={th.colors[c.key] !== DEFAULT_THEME.colors[c.key] ? () => setColor(c.key, undefined) : undefined}
          >
            <ColorInput value={th.colors[c.key]} onChange={(v) => setColor(c.key, v)} noTheme allowNone={false} placeholder="Couleur d'origine" />
          </Field>
        ))}
      </Group>

      <Group title="Polices d'écriture">
        <p className="text-[11px] text-zinc-500 -mt-1">Associations toutes prêtes :</p>
        <div className="grid grid-cols-2 gap-2">
          {FONT_PAIRS.map((p) => {
            const active = p.fonts.display === th.fonts.display && p.fonts.sans === th.fonts.sans && p.fonts.script === th.fonts.script;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => set.theme({ fonts: { ...p.fonts } }, "theme:fonts")}
                className={`rounded-xl border p-2 text-left hover:border-rose-300 ${active ? "border-rose-400 ring-2 ring-rose-100" : "border-zinc-200"}`}
              >
                <span className="block text-lg leading-tight text-zinc-800 truncate" style={{ fontFamily: fontStack(p.fonts.display) }}>
                  Glam
                </span>
                <span className="block text-base leading-tight text-rose-700 truncate" style={{ fontFamily: fontStack(p.fonts.script) }}>
                  beauty
                </span>
                <span className="block mt-1 text-[11px] font-medium text-zinc-500 truncate">{p.name}</span>
              </button>
            );
          })}
        </div>
        <Field label="Titres" hint="Grands titres classiques">
          <FontSelect value={th.fonts.display} onChange={(v) => set.theme({ fonts: { ...th.fonts, display: v || DEFAULT_THEME.fonts.display } })} allowTheme={false} />
        </Field>
        <Field label="Texte courant" hint="Paragraphes, menu, boutons">
          <FontSelect value={th.fonts.sans} onChange={(v) => set.theme({ fonts: { ...th.fonts, sans: v || DEFAULT_THEME.fonts.sans } })} allowTheme={false} />
        </Field>
        <Field label="Écriture manuscrite" hint="Titres décoratifs (ex. « Shop All »)">
          <FontSelect value={th.fonts.script} onChange={(v) => set.theme({ fonts: { ...th.fonts, script: v || DEFAULT_THEME.fonts.script } })} allowTheme={false} />
        </Field>
      </Group>

      <Group title="Formes et tailles">
        <Field label="Taille du texte de base" onReset={th.baseFontSize !== DEFAULT_THEME.baseFontSize ? () => set.theme({ baseFontSize: DEFAULT_THEME.baseFontSize }) : undefined}>
          <NumberInput value={th.baseFontSize} onChange={(v) => set.theme({ baseFontSize: v ?? DEFAULT_THEME.baseFontSize }, "theme:base")} min={12} max={22} unit="px" />
        </Field>
        <Field label="Arrondi des cartes et cadres" onReset={th.radius !== DEFAULT_THEME.radius ? () => set.theme({ radius: DEFAULT_THEME.radius }) : undefined}>
          <NumberInput value={th.radius} onChange={(v) => set.theme({ radius: v ?? 0 }, "theme:radius")} min={0} max={40} unit="px" />
        </Field>
        <Field label="Arrondi des boutons" hint="Boutons des pages, « Ajouter au panier » et « Commander ». Au maximum, ils sont tout ronds" onReset={th.buttonRadius !== DEFAULT_THEME.buttonRadius ? () => set.theme({ buttonRadius: DEFAULT_THEME.buttonRadius }) : undefined}>
          <NumberInput value={Math.min(th.buttonRadius, 40)} onChange={(v) => set.theme({ buttonRadius: v === undefined ? 999 : v >= 40 ? 999 : v }, "theme:btnradius")} min={0} max={40} unit="px" />
        </Field>
      </Group>

      <Group title="Fiches produit (catalogue)" defaultOpen={false}>
        <Field label="Présentation">
          <Segmented
            value={card.layout}
            onChange={(v) => set.card({ layout: v })}
            options={[
              { value: "boutique", label: "Boutique" },
              { value: "classic", label: "Classique" },
            ]}
          />
        </Field>
        <p className="text-[11px] text-zinc-500 -mt-1">
          Boutique : texte centré et grand bouton « Add to cart » sous la photo. Classique : petit bouton + rond sur la photo.
        </p>
        <Field label="Alignement du texte">
          <Segmented
            value={card.align}
            onChange={(v) => set.card({ align: v })}
            options={[
              { value: "left", label: "À gauche" },
              { value: "center", label: "Centré" },
            ]}
          />
        </Field>
        <Field label="Police du nom des produits" hint="Aussi utilisée pour le titre de la page d'un produit">
          <FontSelect value={card.titleFont} onChange={(v) => set.card({ titleFont: v || DEFAULT_SETTINGS.productCard.titleFont })} />
        </Field>
        <Field label="Épaisseur du nom">
          <Select
            value={String(card.titleWeight || 700)}
            onChange={(v) => set.card({ titleWeight: Number(v) })}
            options={[400, 500, 600, 700, 800].map((w) => ({ value: String(w), label: WEIGHT_LABELS[w] ?? String(w) }))}
          />
        </Field>
        <Field label="Taille du nom">
          <NumberInput value={card.titleSize} onChange={(v) => set.card({ titleSize: v ?? 15 }, "card:tsize")} min={10} max={28} unit="px" />
        </Field>
        <Toggle checked={card.titleUppercase} onChange={(v) => set.card({ titleUppercase: v })} label="Nom en MAJUSCULES" />
        <Field label="Taille du prix">
          <NumberInput value={card.priceSize} onChange={(v) => set.card({ priceSize: v ?? 17 }, "card:psize")} min={10} max={30} unit="px" />
        </Field>
        <Field label="Forme de la photo">
          <Select value={card.imageRatio} onChange={(v) => set.card({ imageRatio: v })} options={RATIO_CHOICES} />
        </Field>
        <Field label="Cadrage de la photo">
          <Segmented
            value={card.imageFit}
            onChange={(v) => set.card({ imageFit: v })}
            options={[
              { value: "cover", label: "Remplir" },
              { value: "contain", label: "Photo entière" },
            ]}
          />
        </Field>
        <Field label="Fond derrière la photo" hint="Vide = une couleur pastel différente pour chaque produit">
          <ColorInput value={card.imageBg} onChange={(v) => set.card({ imageBg: v ?? "" }, "card:imgbg")} />
        </Field>
        <Field label="Arrondi">
          <NumberInput value={card.radius} onChange={(v) => set.card({ radius: v ?? 0 }, "card:radius")} min={0} max={40} unit="px" />
        </Field>
        <Toggle checked={card.border} onChange={(v) => set.card({ border: v })} label="Bordure autour de la fiche" />
        <Field label="Ombre">
          <Segmented
            value={card.shadow}
            onChange={(v) => set.card({ shadow: v })}
            options={[
              { value: "none", label: "Aucune" },
              { value: "sm", label: "Légère" },
              { value: "md", label: "Moyenne" },
              { value: "lg", label: "Forte" },
            ]}
          />
        </Field>
        <Field label="Effet au survol">
          <Select
            value={card.hover}
            onChange={(v) => set.card({ hover: v })}
            options={[
              { value: "none", label: "Aucun" },
              { value: "zoom", label: "Zoom sur la photo" },
              { value: "lift", label: "La fiche se soulève" },
              { value: "lift-zoom", label: "Se soulève + zoom" },
            ]}
          />
        </Field>
        <Field label="Fond de la fiche">
          <ColorInput value={card.bg} onChange={(v) => set.card({ bg: v ?? DEFAULT_SETTINGS.productCard.bg }, "card:bg")} />
        </Field>
        <Field label="Nom du produit : couleur">
          <ColorInput value={card.titleColor} onChange={(v) => set.card({ titleColor: v ?? DEFAULT_SETTINGS.productCard.titleColor }, "card:title")} />
        </Field>
        <Field label="Prix : couleur">
          <ColorInput value={card.priceColor} onChange={(v) => set.card({ priceColor: v ?? DEFAULT_SETTINGS.productCard.priceColor }, "card:price")} />
        </Field>
        <Field label="Bouton « ajouter » : fond">
          <ColorInput value={card.buttonBg} onChange={(v) => set.card({ buttonBg: v ?? DEFAULT_SETTINGS.productCard.buttonBg }, "card:btnbg")} />
        </Field>
        <Field label="Bouton « ajouter » : texte">
          <ColorInput value={card.buttonColor} onChange={(v) => set.card({ buttonColor: v ?? DEFAULT_SETTINGS.productCard.buttonColor }, "card:btncolor")} />
        </Field>
        {card.layout === "boutique" && (
          <Field label="Bouton « ajouter » : arrondi">
            <NumberInput
              value={Math.min(card.buttonRadius, 40)}
              onChange={(v) => set.card({ buttonRadius: v === undefined ? 0 : v >= 40 ? 999 : v }, "card:btnradius")}
              min={0}
              max={40}
              unit="px"
            />
          </Field>
        )}
        <Toggle checked={card.showCategory} onChange={(v) => set.card({ showCategory: v })} label="Afficher la catégorie" />
        <Toggle checked={card.showRating} onChange={(v) => set.card({ showRating: v })} label="Afficher les étoiles" />
        <Toggle checked={card.showBadges} onChange={(v) => set.card({ showBadges: v })} label="Afficher les badges (Nouveau, Promo…)" />
        <Toggle checked={card.showAddButton} onChange={(v) => set.card({ showAddButton: v })} label="Bouton « ajouter au panier »" />
        <p className="text-[11px] text-zinc-400">Les textes des boutons (« Add to cart », « Choose shade ») se changent dans Textes → Catalogue.</p>
      </Group>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Header & menu
// ---------------------------------------------------------------------------

type HeaderSection = "topbar" | "logo" | "colors" | "sizes" | "options" | "menu" | "pills" | "drawer" | "simple";

function sectionsFor(focus: string | undefined): HeaderSection[] | null {
  if (!focus) return null;
  if (focus === "topbar") return ["topbar"];
  if (focus === "logo") return ["logo"];
  if (focus === "main") return ["logo", "colors", "sizes", "options"];
  if (focus === "icons") return ["options", "colors"];
  if (focus === "nav" || focus.startsWith("nav:")) return ["menu", "colors", "sizes"];
  if (focus === "pills") return ["pills"];
  if (focus === "drawer") return ["drawer"];
  if (focus === "simple") return ["simple"];
  return null;
}

export function HeaderPanel({ focus }: { focus?: string }) {
  const set = useSetters();
  const { ed } = set;
  const h = ed.content.header;
  const only = sectionsFor(focus);
  const show = (s: HeaderSection) => !only || only.includes(s);
  const focusNav = focus?.startsWith("nav:") ? focus.slice(4) : undefined;
  const topbarPlain = richToPlain(h.topbar.text);
  const topbarFormatted = Array.isArray(h.topbar.text) && h.topbar.text.some((r) => r.b || r.i || r.u || r.s || r.c || r.h);

  return (
    <div className="h-full overflow-y-auto">
      {show("topbar") && (
        <Group title="Bandeau d'annonce (tout en haut)">
          <Toggle checked={h.topbar.show} onChange={(v) => set.topbar({ show: v })} label="Afficher le bandeau" />
          <Field label="Texte" hint="Astuce : double-cliquez sur le bandeau dans la page pour l'écrire directement, avec couleurs et gras. {threshold} = montant de la livraison gratuite.">
            <TextInput value={topbarPlain} onChange={(v) => set.topbar({ text: v }, "topbar:text")} multiline rows={2} />
          </Field>
          {topbarFormatted && <p className="text-[11px] text-amber-700 bg-amber-50 rounded-lg px-2 py-1.5">Ce texte a des couleurs ou du gras : si vous le changez ici, la mise en forme sera retirée.</p>}
          <Field label="Autres messages (ils s'affichent l'un après l'autre)" hint="Ex. : « PINK FRIDAY · 50% OFF TODAY ONLY ». Chaque message reste environ 4 secondes.">
            <div className="space-y-2">
              {h.topbar.more.map((m, i) => (
                <div key={i} className="flex items-start gap-1.5">
                  <div className="flex-1 min-w-0">
                    <TextInput
                      value={m}
                      onChange={(v) => set.topbar({ more: h.topbar.more.map((x, j) => (j === i ? v : x)) }, `topbar:more:${i}`)}
                      placeholder={`Message ${i + 2}`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => set.topbar({ more: h.topbar.more.filter((_, j) => j !== i) })}
                    className="shrink-0 h-9 px-2 rounded-lg text-xs text-red-600 hover:bg-red-50"
                    aria-label={`Supprimer le message ${i + 2}`}
                  >
                    Supprimer
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => set.topbar({ more: [...h.topbar.more, ""] })}
                className="w-full h-9 rounded-lg border border-dashed border-gray-300 text-xs font-medium text-gray-600 hover:bg-gray-50"
              >
                + Ajouter un message
              </button>
            </div>
          </Field>
          <Field label="Couleur de fond">
            <ColorInput value={h.topbar.bg} onChange={(v) => set.topbar({ bg: v ?? DEFAULT_HEADER.topbar.bg }, "topbar:bg")} />
          </Field>
          <Field label="Couleur du texte">
            <ColorInput value={h.topbar.color} onChange={(v) => set.topbar({ color: v ?? DEFAULT_HEADER.topbar.color }, "topbar:color")} />
          </Field>
          <Field label="Taille du texte (ordinateur)">
            <NumberInput value={h.topbar.fontSize} onChange={(v) => set.topbar({ fontSize: v ?? 14 }, "topbar:fs")} min={9} max={28} unit="px" />
          </Field>
          <Field label="Taille du texte (téléphone)">
            <NumberInput value={h.topbar.mobileFontSize} onChange={(v) => set.topbar({ mobileFontSize: v ?? 11 }, "topbar:mfs")} min={8} max={24} unit="px" />
          </Field>
          <Toggle checked={h.topbar.showHeart} onChange={(v) => set.topbar({ showHeart: v })} label="Petit cœur à la fin" />
          <Toggle checked={h.topbar.marquee} onChange={(v) => set.topbar({ marquee: v })} label="Texte qui défile" />
          <Field label="Lien quand on clique dessus">
            <LinkInput value={h.topbar.link} onChange={(l) => set.topbar({ link: l ?? { type: "none" } })} content={ed.content} />
          </Field>
        </Group>
      )}

      {show("logo") && (
        <Group title="Logo">
          <Segmented
            value={h.logo.mode}
            onChange={(v) => set.logo({ mode: v })}
            options={[
              { value: "text", label: "Nom écrit" },
              { value: "image", label: "Image" },
            ]}
          />
          {h.logo.mode === "text" ? (
            <>
              <Field
                label="Texte du logo"
                hint="Astuce : double-cliquez sur le logo dans la page pour l'écrire directement, et sélectionnez une lettre pour changer sa couleur."
              >
                <TextInput value={richToPlain(h.logo.text)} onChange={(v) => set.logo({ text: v }, "logo:text")} />
              </Field>
              {Array.isArray(h.logo.text) && h.logo.text.some((r) => r.c || r.z || r.f || r.b || r.i) && (
                <p className="text-[11px] text-amber-700 bg-amber-50 rounded-lg px-2 py-1.5">
                  Le logo a une lettre en couleur : si vous le changez ici, elle redeviendra comme les autres.{" "}
                  <button type="button" className="underline" onClick={() => set.logo({ text: DEFAULT_HEADER.logo.text })}>
                    Revenir à GLAM4LESS
                  </button>
                </p>
              )}
              <Field label="Police">
                <FontSelect value={h.logo.font} onChange={(v) => set.logo({ font: v || DEFAULT_HEADER.logo.font })} />
              </Field>
              <Field label="Couleur">
                <ColorInput value={h.logo.color} onChange={(v) => set.logo({ color: v ?? DEFAULT_HEADER.logo.color }, "logo:color")} />
              </Field>
              <Field label="Taille (ordinateur)">
                <NumberInput value={h.logo.size} onChange={(v) => set.logo({ size: v ?? 50 }, "logo:size")} min={16} max={120} unit="px" />
              </Field>
              <Field label="Taille (téléphone)">
                <NumberInput value={h.logo.mobileSize} onChange={(v) => set.logo({ mobileSize: v ?? 29 }, "logo:msize")} min={12} max={60} unit="px" />
              </Field>
              <Field label="Épaisseur">
                <Select
                  value={String(h.logo.weight || 400)}
                  onChange={(v) => set.logo({ weight: Number(v) })}
                  options={[300, 400, 500, 600, 700, 800].map((w) => ({ value: String(w), label: WEIGHT_LABELS[w] ?? String(w) }))}
                />
              </Field>
              <Field label="Espace entre les lettres">
                <NumberInput value={h.logo.letterSpacing} onChange={(v) => set.logo({ letterSpacing: v ?? 0 }, "logo:ls")} min={-4} max={20} step={0.5} unit="px" />
              </Field>
            </>
          ) : (
            <>
              <MediaInput kind="image" value={h.logo.src} onChange={(v) => set.logo({ src: v || DEFAULT_HEADER.logo.src })} removable={false} />
              <Field label="Hauteur (ordinateur)">
                <NumberInput value={h.logo.height} onChange={(v) => set.logo({ height: v ?? 96 }, "logo:h")} min={24} max={240} unit="px" />
              </Field>
              <Field label="Hauteur (téléphone)">
                <NumberInput value={h.logo.mobileHeight} onChange={(v) => set.logo({ mobileHeight: v ?? 44 }, "logo:mh")} min={20} max={120} unit="px" />
              </Field>
            </>
          )}
          <Field label="Description du logo" hint="Lue par Google et les lecteurs d'écran">
            <TextInput value={h.logo.alt} onChange={(v) => set.logo({ alt: v }, "logo:alt")} />
          </Field>
        </Group>
      )}

      {show("colors") && (
        <Group title="Couleurs de l'en-tête">
          <Field label="Fond (zone du logo)">
            <ColorInput value={h.bg} onChange={(v) => set.header({ bg: v ?? DEFAULT_HEADER.bg }, "header:bg")} />
          </Field>
          <Field label="Fond du menu">
            <ColorInput value={h.navBg} onChange={(v) => set.header({ navBg: v ?? DEFAULT_HEADER.navBg }, "header:navBg")} />
          </Field>
          <Field label="Liens du menu">
            <ColorInput value={h.color} onChange={(v) => set.header({ color: v ?? DEFAULT_HEADER.color }, "header:color")} />
          </Field>
          <Field label="Lien de la page ouverte">
            <ColorInput value={h.activeColor} onChange={(v) => set.header({ activeColor: v ?? DEFAULT_HEADER.activeColor }, "header:active")} />
          </Field>
          <Field label="Icônes (recherche, panier, menu)">
            <ColorInput value={h.iconColor} onChange={(v) => set.header({ iconColor: v ?? DEFAULT_HEADER.iconColor }, "header:icon")} />
          </Field>
          <Field label="Pastille du panier : fond">
            <ColorInput value={h.badgeBg} onChange={(v) => set.header({ badgeBg: v ?? DEFAULT_HEADER.badgeBg }, "header:badgeBg")} />
          </Field>
          <Field label="Pastille du panier : chiffre">
            <ColorInput value={h.badgeColor} onChange={(v) => set.header({ badgeColor: v ?? DEFAULT_HEADER.badgeColor }, "header:badgeColor")} />
          </Field>
        </Group>
      )}

      {show("sizes") && (
        <Group title="Tailles de l'en-tête">
          <Field label="Hauteur de la zone du logo (ordinateur)">
            <NumberInput value={h.height} onChange={(v) => set.header({ height: v ?? 112 }, "header:h")} min={48} max={260} unit="px" />
          </Field>
          <Field label="Hauteur de l'en-tête (téléphone)">
            <NumberInput value={h.mobileHeight} onChange={(v) => set.header({ mobileHeight: v ?? 64 }, "header:mh")} min={44} max={140} unit="px" />
          </Field>
          <Field label="Taille des liens du menu">
            <NumberInput value={h.navFontSize} onChange={(v) => set.header({ navFontSize: v ?? 15 }, "header:navfs")} min={10} max={26} unit="px" />
          </Field>
          <Field label="Espace entre les liens">
            <NumberInput value={h.navGap} onChange={(v) => set.header({ navGap: v ?? 48 }, "header:gap")} min={8} max={120} unit="px" />
          </Field>
          <Field label="Police du menu">
            <FontSelect value={h.navFontFamily} onChange={(v) => set.header({ navFontFamily: v || DEFAULT_HEADER.navFontFamily })} />
          </Field>
        </Group>
      )}

      {show("options") && (
        <Group title="Options">
          <Toggle checked={h.sticky} onChange={(v) => set.header({ sticky: v })} label="Le menu reste visible en descendant" />
          <Toggle checked={h.showSearch} onChange={(v) => set.header({ showSearch: v })} label="Bouton de recherche" />
          <Toggle checked={h.showAccount} onChange={(v) => set.header({ showAccount: v })} label="Icône « Mes commandes » (bonhomme, ordinateur)" />
          {h.showAccount && (
            <Field label="Lien de l'icône bonhomme" hint="Par défaut : la page « Mes commandes » (/order) qui liste les commandes passées depuis le téléphone du client.">
              <LinkInput value={h.accountLink} onChange={(l) => set.header({ accountLink: l ?? DEFAULT_HEADER.accountLink })} content={ed.content} />
            </Field>
          )}
          <Toggle checked={h.shadow} onChange={(v) => set.header({ shadow: v })} label="Ombre sous l'en-tête" />
        </Group>
      )}

      {show("menu") && (
        <Group title="Liens du menu">
          <NavEditor focusId={focusNav} />
        </Group>
      )}

      {show("pills") && (
        <Group title="Pastilles des catégories (téléphone)">
          <Toggle checked={h.mobileCategoryPills} onChange={(v) => set.header({ mobileCategoryPills: v })} label="Afficher les pastilles" />
          <Toggle checked={h.mobileBar !== false} onChange={(v) => set.header({ mobileBar: v })} label="Barre en bas du téléphone (accueil, recherche, favoris, panier)" />
          <Field label="Pastille choisie : fond">
            <ColorInput value={h.pillActiveBg} onChange={(v) => set.header({ pillActiveBg: v ?? DEFAULT_HEADER.pillActiveBg }, "pill:abg")} />
          </Field>
          <Field label="Pastille choisie : texte">
            <ColorInput value={h.pillActiveColor} onChange={(v) => set.header({ pillActiveColor: v ?? DEFAULT_HEADER.pillActiveColor }, "pill:acolor")} />
          </Field>
          <Field label="Autres pastilles : fond">
            <ColorInput value={h.pillBg} onChange={(v) => set.header({ pillBg: v ?? DEFAULT_HEADER.pillBg }, "pill:bg")} />
          </Field>
          <Field label="Autres pastilles : texte">
            <ColorInput value={h.pillColor} onChange={(v) => set.header({ pillColor: v ?? DEFAULT_HEADER.pillColor }, "pill:color")} />
          </Field>
          <p className="text-[11px] text-zinc-400">La liste des catégories se modifie dans Réglages → Catégories.</p>
        </Group>
      )}

      {show("drawer") && (
        <Group title="Menu du téléphone (☰)">
          <Field label="Titre">
            <TextInput value={h.drawer.title} onChange={(v) => set.drawer({ title: v }, "drawer:title")} />
          </Field>
          <Toggle checked={h.drawer.showCategories} onChange={(v) => set.drawer({ showCategories: v })} label="Afficher les catégories" />
          {h.drawer.showCategories && (
            <>
              <Field label="Titre des catégories">
                <TextInput value={h.drawer.categoriesTitle} onChange={(v) => set.drawer({ categoriesTitle: v }, "drawer:ctitle")} />
              </Field>
              <Field label="Texte « tous les produits »">
                <TextInput value={h.drawer.allLabel} onChange={(v) => set.drawer({ allLabel: v }, "drawer:all")} />
              </Field>
            </>
          )}
          <Field label="Liens en bas du menu">
            <ChildLinks
              items={h.drawer.links}
              onChange={(links, key) => set.drawer({ links }, key)}
              withIcon
              addLabel="Ajouter un lien"
              keyPrefix="drawer"
            />
          </Field>
        </Group>
      )}

      {show("simple") && (
        <Group title="En-tête simple (À propos, Livraison, fiche produit)">
          <Field label="Texte du lien retour">
            <TextInput value={h.simple.backLabel} onChange={(v) => set.simple({ backLabel: v }, "simple:back")} />
          </Field>
          <Field label="Couleur de fond">
            <ColorInput value={h.simple.bg} onChange={(v) => set.simple({ bg: v ?? DEFAULT_HEADER.simple.bg }, "simple:bg")} />
          </Field>
          <Field label="Couleur du texte">
            <ColorInput value={h.simple.color} onChange={(v) => set.simple({ color: v ?? DEFAULT_HEADER.simple.color }, "simple:color")} />
          </Field>
          <Toggle checked={h.simple.showLogo} onChange={(v) => set.simple({ showLogo: v })} label="Logo de la boutique au milieu (le même qu'en haut de l'accueil)" />
          <Toggle checked={h.simple.showIcons} onChange={(v) => set.simple({ showIcons: v })} label="Icônes recherche + panier à droite" />
        </Group>
      )}
    </div>
  );
}

function NavEditor({ focusId }: { focusId?: string }) {
  const ed = useEditor();
  const nav = ed.content.header.nav;
  const parentOfFocus = focusId ? nav.find((it) => it.id === focusId || it.children?.some((c) => c.id === focusId))?.id : undefined;
  const [open, setOpen] = useState<string | null>(parentOfFocus ?? null);
  const [lastFocus, setLastFocus] = useState(parentOfFocus);
  if (lastFocus !== parentOfFocus) {
    setLastFocus(parentOfFocus);
    if (parentOfFocus) setOpen(parentOfFocus);
  }

  const setNav = (next: NavItem[], key?: string) => ed.update((c) => ({ ...c, header: { ...c.header, nav: next } }), key);
  const setItem = (id: string, patch: Partial<NavItem>, key?: string) => setNav(nav.map((it) => (it.id === id ? { ...it, ...patch } : it)), key);

  const add = () => {
    const id = newId("nav");
    setNav([...nav, { id, label: "Nouveau lien", link: { type: "products" } }]);
    setOpen(id);
  };

  return (
    <div className="space-y-2">
      {nav.map((it, i) => {
        const isOpen = open === it.id;
        return (
          <div key={it.id} className={`rounded-xl border ${isOpen ? "border-rose-200 bg-rose-50/30" : "border-zinc-200"}`}>
            <div className="flex items-center gap-0.5 p-1">
              <button type="button" onClick={() => setOpen(isOpen ? null : it.id)} className="flex-1 min-w-0 flex items-center gap-1.5 px-1.5 h-8 text-left">
                {isOpen ? <ChevronDown size={14} className="text-zinc-400 shrink-0" /> : <ChevronRight size={14} className="text-zinc-400 shrink-0" />}
                <span className="text-sm font-medium text-zinc-800 truncate">{it.label || "(sans texte)"}</span>
                {!!it.children?.length && <span className="text-[11px] text-zinc-400 shrink-0">· {it.children.length} sous-liens</span>}
              </button>
              <SmallBtn title="Monter" onClick={() => setNav(moveIn(nav, i, -1))} disabled={i === 0}>
                <ArrowUp size={14} />
              </SmallBtn>
              <SmallBtn title="Descendre" onClick={() => setNav(moveIn(nav, i, 1))} disabled={i === nav.length - 1}>
                <ArrowDown size={14} />
              </SmallBtn>
              <SmallBtn
                title="Supprimer"
                danger
                onClick={() => {
                  if (confirm(`Supprimer « ${it.label} » du menu ?`)) setNav(nav.filter((x) => x.id !== it.id));
                }}
              >
                <Trash2 size={14} />
              </SmallBtn>
            </div>
            {isOpen && (
              <div className="px-3 pb-3 space-y-3">
                <Field label="Texte">
                  <TextInput value={it.label} onChange={(v) => setItem(it.id, { label: v }, `nav:${it.id}:label`)} />
                </Field>
                <Field label="Lien" hint={it.children?.length ? "Avec des sous-liens, ce lien ouvre un petit menu déroulant." : undefined}>
                  <LinkInput value={it.link} onChange={(l) => setItem(it.id, { link: l ?? { type: "none" } })} content={ed.content} />
                </Field>
                <Field label="Sous-liens (menu déroulant)">
                  <ChildLinks
                    items={it.children ?? []}
                    onChange={(children, key) => setItem(it.id, { children: children.length ? children : undefined }, key)}
                    addLabel="Ajouter un sous-lien"
                    keyPrefix={`nav:${it.id}`}
                    focusId={focusId}
                  />
                </Field>
              </div>
            )}
          </div>
        );
      })}
      <button type="button" onClick={add} className="w-full h-9 rounded-xl border border-dashed border-zinc-300 text-sm text-zinc-600 hover:bg-zinc-50 flex items-center justify-center gap-1.5">
        <Plus size={14} /> Ajouter un lien au menu
      </button>
    </div>
  );
}

function ChildLinks({
  items,
  onChange,
  withIcon = false,
  addLabel,
  keyPrefix,
  focusId,
}: {
  items: NavChild[];
  onChange: (items: NavChild[], key?: string) => void;
  withIcon?: boolean;
  addLabel: string;
  keyPrefix: string;
  focusId?: string;
}) {
  const ed = useEditor();
  const [open, setOpen] = useState<string | null>(focusId && items.some((c) => c.id === focusId) ? focusId : null);
  const setChild = (id: string, patch: Partial<NavChild>, key?: string) => onChange(items.map((c) => (c.id === id ? { ...c, ...patch } : c)), key);
  return (
    <div className="space-y-1.5">
      {items.map((c, i) => {
        const isOpen = open === c.id;
        return (
          <div key={c.id} className="rounded-lg border border-zinc-200 bg-white">
            <div className="flex items-center gap-0.5 p-0.5">
              <button type="button" onClick={() => setOpen(isOpen ? null : c.id)} className="flex-1 min-w-0 flex items-center gap-1.5 px-2 h-8 text-left">
                {isOpen ? <ChevronDown size={13} className="text-zinc-400 shrink-0" /> : <ChevronRight size={13} className="text-zinc-400 shrink-0" />}
                <span className="text-[13px] text-zinc-700 truncate">{c.label || "(sans texte)"}</span>
              </button>
              <SmallBtn title="Monter" onClick={() => onChange(moveIn(items, i, -1))} disabled={i === 0}>
                <ArrowUp size={13} />
              </SmallBtn>
              <SmallBtn title="Descendre" onClick={() => onChange(moveIn(items, i, 1))} disabled={i === items.length - 1}>
                <ArrowDown size={13} />
              </SmallBtn>
              <SmallBtn title="Supprimer" danger onClick={() => onChange(items.filter((x) => x.id !== c.id))}>
                <Trash2 size={13} />
              </SmallBtn>
            </div>
            {isOpen && (
              <div className="px-2.5 pb-2.5 space-y-2.5">
                <Field label="Texte">
                  <TextInput value={c.label} onChange={(v) => setChild(c.id, { label: v }, `${keyPrefix}:${c.id}:label`)} />
                </Field>
                <Field label="Lien">
                  <LinkInput value={c.link} onChange={(l: LinkTarget | undefined) => setChild(c.id, { link: l ?? { type: "none" } })} content={ed.content} />
                </Field>
                {withIcon && (
                  <Field label="Icône">
                    <IconSelect value={c.icon} onChange={(v) => setChild(c.id, { icon: v || undefined })} allowNone />
                  </Field>
                )}
              </div>
            )}
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => {
          const id = newId("lnk");
          onChange([...items, { id, label: "Nouveau lien", link: { type: "none" }, ...(withIcon ? { icon: "heart" } : {}) }]);
          setOpen(id);
        }}
        className="w-full h-8 rounded-lg border border-dashed border-zinc-300 text-[13px] text-zinc-600 hover:bg-zinc-50 flex items-center justify-center gap-1"
      >
        <Plus size={13} /> {addLabel}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shop texts
// ---------------------------------------------------------------------------

function TextField({ def }: { def: TextDef }) {
  const ed = useEditor();
  const value = ed.content.texts[def.key] ?? def.value;
  const tokens = def.value.match(/\{\w+\}/g) ?? [];
  const missing = tokens.filter((t) => !value.includes(t));
  const set = (v: string) => ed.update((c) => ({ ...c, texts: { ...c.texts, [def.key]: v } }), `text:${def.key}`);
  return (
    <Field
      label={def.label}
      onReset={value !== def.value ? () => set(def.value) : undefined}
      hint={tokens.length ? `${tokens.join(", ")} : remplacé automatiquement (à garder tel quel).` : undefined}
    >
      <TextInput value={value} onChange={set} multiline={def.value.length > 48} rows={2} />
      {missing.length > 0 && <p className="mt-1 text-[11px] text-amber-700">Attention : {missing.join(", ")} a été retiré du texte.</p>}
    </Field>
  );
}

export function TextsPanel() {
  const [q, setQ] = useState("");
  const ed = useEditor();
  const query = fold(q.trim());
  const defs = useMemo(
    () => TEXT_DEFS.filter((d) => !query || fold(`${d.label} ${d.value} ${ed.content.texts[d.key] ?? ""} ${d.group}`).includes(query)),
    [query, ed.content.texts]
  );
  const groups = TEXT_GROUPS.filter((g) => defs.some((d) => d.group === g));
  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-3 border-b border-zinc-100 shrink-0 space-y-2">
        <p className="text-[11px] text-zinc-500 leading-snug">
          Toutes les phrases fixes de la boutique (panier, commande, fiche produit…). Vous pouvez aussi double-cliquer sur un texte directement dans la page.
        </p>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un texte…" className={`${inputCls} pl-8`} />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {groups.map((g) => (
          <Group key={`${g}-${query ? "q" : ""}`} title={g} defaultOpen={!!query}>
            {defs
              .filter((d) => d.group === g)
              .map((d) => (
                <TextField key={d.key} def={d} />
              ))}
          </Group>
        ))}
        {groups.length === 0 && <p className="p-4 text-sm text-zinc-400">Aucun texte trouvé.</p>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

function CategoriesEditor() {
  const set = useSetters();
  const cats = set.ed.content.settings.categories;
  const [draft, setDraft] = useState("");
  const update = (next: string[], key?: string) => set.settings({ categories: next }, key);
  const addCat = () => {
    const v = draft.trim();
    if (!v || cats.includes(v)) return;
    update([...cats, v]);
    setDraft("");
  };
  return (
    <div className="space-y-1.5">
      {cats.map((c, i) => (
        <div key={i} className="flex items-center gap-1">
          <input value={c} onChange={(e) => update(cats.map((x, j) => (j === i ? e.target.value : x)), `cat:${i}`)} className={inputCls} />
          <SmallBtn title="Monter" onClick={() => update(moveIn(cats, i, -1))} disabled={i === 0}>
            <ArrowUp size={14} />
          </SmallBtn>
          <SmallBtn title="Descendre" onClick={() => update(moveIn(cats, i, 1))} disabled={i === cats.length - 1}>
            <ArrowDown size={14} />
          </SmallBtn>
          <SmallBtn
            title="Supprimer"
            danger
            onClick={() => {
              if (confirm(`Retirer la catégorie « ${c} » ?`)) update(cats.filter((_, j) => j !== i));
            }}
          >
            <Trash2 size={14} />
          </SmallBtn>
        </div>
      ))}
      <div className="flex gap-1.5 pt-1">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addCat()}
          placeholder="Nouvelle catégorie"
          className={inputCls}
        />
        <button type="button" onClick={addCat} disabled={!draft.trim()} className="h-9 px-3 rounded-lg bg-rose-600 text-white text-sm font-medium disabled:opacity-40 shrink-0">
          Ajouter
        </button>
      </div>
      <p className="text-[11px] text-zinc-400 leading-snug">
        Les catégories servent aux pastilles, au menu du téléphone et au classement des produits. Renommer une catégorie ici ne déplace pas les produits déjà rangés dedans : modifiez-les aussi dans l&apos;espace admin.
      </p>
    </div>
  );
}

export function SettingsPanel() {
  const set = useSetters();
  const s = set.ed.content.settings;
  const setIntro = (patch: Partial<Settings["intro"]>, key?: string) => set.settings({ intro: { ...s.intro, ...patch } }, key);
  return (
    <div className="h-full overflow-y-auto">
      <Group title="Boutique">
        <Field label="Nom de la boutique">
          <TextInput value={s.siteName} onChange={(v) => set.settings({ siteName: v }, "s:name")} />
        </Field>
        <Field label="Symbole de la monnaie" hint="Ex. : $, €, LBP">
          <TextInput value={s.currency} onChange={(v) => set.settings({ currency: v }, "s:currency")} />
        </Field>
      </Group>
      <Group title="Animation d’ouverture (porte)">
        <p className="text-[11px] text-zinc-500 leading-snug">
          Une affiche plein écran qui s’ouvre comme deux portes sur le site, avec un son. Montrée une seule fois par visite (pas dans
          l’éditeur ni l’espace admin). Le son ne se joue que si la cliente touche l’écran : les téléphones interdisent le son
          automatique.
        </p>
        <Toggle checked={s.intro.enabled} onChange={(v) => setIntro({ enabled: v })} label="Montrer l’animation" />
        <Field label="Type d’animation">
          <Select
            value={s.intro.style}
            onChange={(v) => setIntro({ style: v as Settings["intro"]["style"] })}
            options={[
              { value: "doors", label: "Deux portes qui s’ouvrent (3D)" },
              { value: "curtain", label: "Portes coulissantes (gauche / droite)" },
              { value: "shutter", label: "Ouverture haut / bas" },
              { value: "lift", label: "Rideau qui remonte" },
              { value: "zoom", label: "Zoom et fondu" },
            ]}
          />
        </Field>
        <Field label="Affiche" hint="Image en hauteur (format téléphone, 9:16).">
          <MediaInput kind="image" value={s.intro.image} onChange={(v) => setIntro({ image: v || DEFAULT_SETTINGS.intro.image })} removable={false} />
        </Field>
        <Field label="Texte en haut" hint="Vide = pas de texte">
          <TextInput value={s.intro.topText} onChange={(v) => setIntro({ topText: v }, "s:intro:top")} />
        </Field>
        <Field label="Ruban 1 (de gauche en haut vers la droite en bas)" hint="Un texte de chaque côté du croisement. Tout vide = pas de ruban.">
          <div className="space-y-1.5">
            <TextInput value={s.intro.ribbon1[0]} onChange={(v) => setIntro({ ribbon1: [v, s.intro.ribbon1[1]] }, "s:intro:r1a")} />
            <TextInput value={s.intro.ribbon1[1]} onChange={(v) => setIntro({ ribbon1: [s.intro.ribbon1[0], v] }, "s:intro:r1b")} />
          </div>
        </Field>
        <Field label="Ruban 2 (de droite en haut vers la gauche en bas)">
          <div className="space-y-1.5">
            <TextInput value={s.intro.ribbon2[0]} onChange={(v) => setIntro({ ribbon2: [v, s.intro.ribbon2[1]] }, "s:intro:r2a")} />
            <TextInput value={s.intro.ribbon2[1]} onChange={(v) => setIntro({ ribbon2: [s.intro.ribbon2[0], v] }, "s:intro:r2b")} />
          </div>
        </Field>
        <Field label="Couleur des rubans">
          <Select
            value={s.intro.ribbonColor}
            onChange={(v) => setIntro({ ribbonColor: v as Settings["intro"]["ribbonColor"] })}
            options={[
              { value: "pink", label: "Rose satin" },
              { value: "red", label: "Rouge (Noël, Saint-Valentin)" },
              { value: "black", label: "Noir et or (Black Friday)" },
              { value: "gold", label: "Doré" },
              { value: "white", label: "Blanc" },
            ]}
          />
        </Field>
        <Field label="Bouton en bas" hint="Invite à toucher l’écran (vide = caché)">
          <TextInput value={s.intro.hint} onChange={(v) => setIntro({ hint: v }, "s:intro:hint")} />
        </Field>
        <Toggle checked={s.intro.sound} onChange={(v) => setIntro({ sound: v })} label="Son" />
        {s.intro.sound && (
          <Field label="Quel son ?" hint="Un son court (2 à 6 secondes) est le mieux. Retirer = revenir au son de la porte.">
            <MediaInput kind="audio" value={s.intro.soundUrl || undefined} onChange={(v) => setIntro({ soundUrl: v })} />
            {!s.intro.soundUrl && <p className="text-[11px] text-zinc-500 mt-1">Actuellement : le son de la porte.</p>}
          </Field>
        )}
        <Field
          label="S’ouvre toute seule après"
          hint="Si personne ne touche l’écran, les portes s’ouvrent seules mais sans son (les téléphones l’interdisent). 0 = attendre que la cliente touche : tout le monde entend le son."
        >
          <NumberInput value={s.intro.autoOpen} onChange={(v) => setIntro({ autoOpen: v ?? 0 }, "s:intro:auto")} min={0} max={15} step={0.5} unit="s" />
        </Field>
        <button
          type="button"
          onClick={() => set.ed.previewIntro()}
          className="w-full h-10 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800"
        >
          ▶ Voir l’animation
        </button>
        <p className="text-[11px] text-zinc-400 leading-snug">
          Joue l’animation dans l’aperçu avec vos réglages (touchez l’affiche pour l’ouvrir avec le son). Sur le site publié, elle se montre une fois par visite :
          ouvrez-le dans un nouvel onglet pour la revoir.
        </p>
      </Group>
      <Group title="Livraison">
        <Field label="Prix de la livraison à Beirut">
          <NumberInput value={s.deliveryFee} onChange={(v) => set.settings({ deliveryFee: v ?? 0 }, "s:fee")} min={0} max={1000} step={0.5} unit={s.currency} />
        </Field>
        <Field
          label="Autres zones de livraison"
          hint="La cliente choisit sa zone en commandant. Prix vide = « confirmé sur WhatsApp » (le prix n'est pas compté dans le total)."
        >
          <div className="space-y-2">
            {s.deliveryZones.map((z, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <div className="flex-1 min-w-0">
                  <TextInput
                    value={z.name}
                    onChange={(v) => set.settings({ deliveryZones: s.deliveryZones.map((x, j) => (j === i ? { ...x, name: v } : x)) }, `s:zone:${i}:name`)}
                    placeholder="Nom de la zone"
                  />
                </div>
                <div className="w-28 shrink-0">
                  <NumberInput
                    value={z.fee ?? undefined}
                    onChange={(v) => set.settings({ deliveryZones: s.deliveryZones.map((x, j) => (j === i ? { ...x, fee: v ?? null } : x)) }, `s:zone:${i}:fee`)}
                    min={0}
                    max={1000}
                    step={0.5}
                    unit={s.currency}
                    slider={false}
                    placeholder="?"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => set.settings({ deliveryZones: s.deliveryZones.filter((_, j) => j !== i) })}
                  className="shrink-0 h-9 w-9 rounded-lg text-red-600 hover:bg-red-50 text-lg leading-none"
                  aria-label={`Supprimer la zone ${z.name}`}
                >
                  ×
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => set.settings({ deliveryZones: [...s.deliveryZones, { name: "", fee: null }] })}
              className="w-full h-9 rounded-lg border border-dashed border-gray-300 text-xs font-medium text-gray-600 hover:bg-gray-50"
            >
              + Ajouter une zone
            </button>
          </div>
        </Field>
        <Field label="Livraison gratuite à partir de" hint="Valable dans toutes les zones. 0 = la livraison n'est jamais gratuite.">
          <NumberInput value={s.freeDeliveryThreshold} onChange={(v) => set.settings({ freeDeliveryThreshold: v ?? 0 }, "s:threshold")} min={0} max={10000} step={1} unit={s.currency} />
        </Field>
      </Group>
      <Group title="Contact">
        <Field label="Numéro WhatsApp des commandes" hint="Avec l'indicatif du pays, sans + ni espaces (ex. : 96170123456). Vide = numéro actuel.">
          <TextInput value={s.whatsappNumber} onChange={(v) => set.settings({ whatsappNumber: v.replace(/[^\d]/g, "") }, "s:wa")} type="tel" placeholder="961…" />
        </Field>
        <Field label="E-mail">
          <TextInput value={s.email} onChange={(v) => set.settings({ email: v.trim() }, "s:email")} type="email" />
        </Field>
        <Field label="Téléphone">
          <TextInput value={s.phone} onChange={(v) => set.settings({ phone: v }, "s:phone")} type="tel" />
        </Field>
      </Group>
      <Group title="Réseaux sociaux">
        <Field label="Instagram">
          <TextInput value={s.instagramUrl} onChange={(v) => set.settings({ instagramUrl: v.trim() }, "s:ig")} placeholder="https://www.instagram.com/…" />
        </Field>
        <Field label="Communauté WhatsApp">
          <TextInput value={s.communityUrl} onChange={(v) => set.settings({ communityUrl: v.trim() }, "s:community")} placeholder="https://chat.whatsapp.com/…" />
        </Field>
        <Field label="TikTok">
          <TextInput value={s.tiktokUrl} onChange={(v) => set.settings({ tiktokUrl: v.trim() }, "s:tiktok")} placeholder="https://www.tiktok.com/@…" />
        </Field>
        <Field label="Facebook">
          <TextInput value={s.facebookUrl} onChange={(v) => set.settings({ facebookUrl: v.trim() }, "s:fb")} placeholder="https://www.facebook.com/…" />
        </Field>
        <p className="text-[11px] text-zinc-400">Laissez vide pour cacher un réseau.</p>
      </Group>
      <Group title="Catégories de produits">
        <CategoriesEditor />
      </Group>
      <Group title="Google (référencement)">
        <Field label="Titre du site sur Google">
          <TextInput value={s.seoTitle} onChange={(v) => set.settings({ seoTitle: v }, "s:seoTitle")} />
        </Field>
        <Field label="Description sur Google">
          <TextInput value={s.seoDescription} onChange={(v) => set.settings({ seoDescription: v }, "s:seoDesc")} multiline rows={3} />
        </Field>
      </Group>
    </div>
  );
}

// ---------------------------------------------------------------------------
// History
// ---------------------------------------------------------------------------

type HistoryRow = { id: number; note: string | null; created_at: string };

export function HistoryPanel() {
  const ed = useEditor();
  const supabase = useMemo(() => createClient(), []);
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number | string | null>(null);

  useEffect(() => {
    let alive = true;
    supabase
      .from("site_content_history")
      .select("id, note, created_at")
      .order("id", { ascending: false })
      .limit(40)
      .then(({ data, error: e }) => {
        if (!alive) return;
        if (e) setError("L'historique n'est pas disponible pour le moment.");
        else setRows((data ?? []) as HistoryRow[]);
      });
    return () => {
      alive = false;
    };
  }, [supabase]);

  const replaceAll = (next: SiteContent, msg: string) => {
    ed.update(() => next);
    ed.toast(msg);
  };

  const restore = async (id: number) => {
    if (!confirm("Remplacer le brouillon actuel par cette version ? (Vous pourrez encore annuler avec la flèche ↶.)")) return;
    setBusy(id);
    const { data, error: e } = await supabase.from("site_content_history").select("content").eq("id", id).single();
    setBusy(null);
    if (e || !data) return ed.toast("Impossible de charger cette version.", "error");
    replaceAll(normalizeContent((data as { content: unknown }).content), "Version restaurée. Cliquez sur « Publier » pour la mettre en ligne.");
  };

  const discard = async () => {
    if (!confirm("Oublier toutes les modifications qui ne sont pas encore publiées ?")) return;
    setBusy("discard");
    const { data, error: e } = await supabase.from("site_content").select("content").eq("id", "published").maybeSingle();
    setBusy(null);
    if (e) return ed.toast("Impossible de charger la version publiée.", "error");
    replaceAll(normalizeContent((data as { content: unknown } | null)?.content ?? null), "Le brouillon est revenu à la version en ligne.");
  };

  const reset = () => {
    if (!confirm("Revenir au modèle de départ (le style boutique rose et noir) ? Toutes les pages ajoutées et les changements seront retirés du brouillon. Rien n'est mis en ligne tant que vous ne publiez pas.")) return;
    replaceAll(defaultContent(), "Brouillon remis au modèle de départ. Publiez pour le mettre en ligne.");
  };

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="h-full overflow-y-auto">
      <Group title="Versions publiées">
        <p className="text-[11px] text-zinc-500 -mt-1">Chaque publication est gardée ici. Vous pouvez revenir à une ancienne version à tout moment.</p>
        {error && <p className="text-sm text-amber-700 bg-amber-50 rounded-lg p-2">{error}</p>}
        {!rows && !error && <p className="text-sm text-zinc-400">Chargement…</p>}
        {rows && rows.length === 0 && <p className="text-sm text-zinc-400">Rien n&apos;a encore été publié avec l&apos;éditeur.</p>}
        <div className="space-y-1.5">
          {rows?.map((r, i) => (
            <div key={r.id} className="flex items-center gap-2 rounded-xl border border-zinc-200 p-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-zinc-800 truncate first-letter:uppercase">{fmt(r.created_at)}</p>
                <p className="text-[11px] text-zinc-400 truncate">{r.note || (i === 0 ? "Version en ligne" : "Publication")}</p>
              </div>
              <button
                type="button"
                onClick={() => restore(r.id)}
                disabled={busy !== null}
                className="h-8 px-3 rounded-lg border border-zinc-200 text-[13px] text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 shrink-0"
              >
                {busy === r.id ? "…" : "Restaurer"}
              </button>
            </div>
          ))}
        </div>
      </Group>
      <Group title="Repartir de zéro">
        <button
          type="button"
          onClick={discard}
          disabled={busy !== null}
          className="w-full h-10 rounded-xl border border-zinc-200 text-sm text-zinc-700 hover:bg-zinc-50 flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <RotateCcw size={14} /> Annuler les modifications non publiées
        </button>
        <button type="button" onClick={reset} className="w-full h-10 rounded-xl border border-red-200 text-sm text-red-700 hover:bg-red-50 flex items-center justify-center gap-2">
          <RotateCcw size={14} /> Revenir au modèle de départ
        </button>
        <p className="text-[11px] text-zinc-500">Le modèle de départ est le style boutique (rose, noir, GLAM4LESS en grand). Vos produits ne sont jamais touchés.</p>
      </Group>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Inspector for things that are not blocks (header parts, shop texts)
// ---------------------------------------------------------------------------

const HEADER_TITLES: Record<string, string> = {
  topbar: "Bandeau d'annonce",
  main: "En-tête",
  logo: "Logo",
  icons: "Icônes de l'en-tête",
  nav: "Menu",
  pills: "Pastilles des catégories",
  drawer: "Menu du téléphone",
  simple: "En-tête simple",
};

export function targetTitle(t: EditTarget): string {
  if (t.kind === "header") return t.part.startsWith("nav:") ? "Lien du menu" : HEADER_TITLES[t.part] ?? "En-tête";
  if (t.kind === "text") return "Texte de la boutique";
  if (t.kind === "theme") return "Thème";
  return "Élément";
}

export function TargetInspector({ target }: { target: EditTarget }) {
  const ed = useEditor();
  if (target.kind === "header") return <HeaderPanel focus={target.part} />;
  if (target.kind === "theme") return <ThemePanel />;
  if (target.kind === "text") {
    const def = TEXT_DEFS.find((d) => d.key === target.key);
    return (
      <div className="h-full overflow-y-auto p-4 space-y-4">
        {def ? <TextField def={def} /> : <p className="text-sm text-zinc-500">Ce texte n&apos;est plus utilisé.</p>}
        <p className="text-[11px] text-zinc-500 leading-snug">Astuce : double-cliquez sur le texte dans la page pour l&apos;écrire directement.</p>
        <button
          type="button"
          onClick={() => ed.openPanel("texts")}
          className="w-full h-9 rounded-lg border border-zinc-200 text-sm text-zinc-700 hover:bg-zinc-50"
        >
          Voir tous les textes de la boutique
        </button>
      </div>
    );
  }
  return null;
}
