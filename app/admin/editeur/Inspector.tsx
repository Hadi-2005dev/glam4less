"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  ArrowUpLeft,
  Copy,
  Lock,
  Monitor,
  Play,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";
import type { Animation, FreePos, Node, RichText, StyleProps } from "@/lib/site/types";
import { findNode } from "@/lib/site/tree";
import { richToPlain } from "@/lib/site/richtext";
import { TYPE_ICONS, TYPE_NAMES } from "@/lib/site/presets";
import { useEditor } from "./context";
import { EdIcon } from "./EdIcon";
import {
  BackgroundInput,
  ColorInput,
  Field,
  FontSelect,
  Group,
  IconSelect,
  LinkInput,
  MediaInput,
  NumberInput,
  Segmented,
  Select,
  SizeInput,
  SpacingInput,
  TextInput,
  Toggle,
} from "./fields";
import { convertMedia, deleteNode, duplicate, hasLocked, moveSibling, patchNode, patchProps, patchStyle, setPos } from "./ops";

const ENTRANCES: { value: NonNullable<Animation["entrance"]>; label: string }[] = [
  { value: "none", label: "Aucune" },
  { value: "fade", label: "Apparition en fondu" },
  { value: "fade-up", label: "Monte en apparaissant" },
  { value: "fade-down", label: "Descend en apparaissant" },
  { value: "fade-left", label: "Arrive de la droite" },
  { value: "fade-right", label: "Arrive de la gauche" },
  { value: "zoom-in", label: "Zoom avant" },
  { value: "zoom-out", label: "Zoom arrière" },
  { value: "slide-up", label: "Glisse vers le haut" },
  { value: "blur", label: "Du flou au net" },
  { value: "flip", label: "Retournement" },
  { value: "bounce", label: "Rebond" },
  { value: "rotate", label: "Rotation" },
];
const LOOPS: { value: NonNullable<Animation["loop"]>; label: string }[] = [
  { value: "none", label: "Aucune" },
  { value: "pulse", label: "Pulsation" },
  { value: "heartbeat", label: "Battement de cœur" },
  { value: "float", label: "Flotte doucement" },
  { value: "bounce", label: "Rebondit" },
  { value: "wiggle", label: "Se dandine" },
  { value: "swing", label: "Balancier" },
  { value: "spin", label: "Tourne" },
  { value: "shine", label: "Reflet brillant" },
];
const HOVERS: { value: NonNullable<Animation["hover"]>; label: string }[] = [
  { value: "none", label: "Aucun" },
  { value: "lift", label: "Se soulève" },
  { value: "lift-zoom", label: "Se soulève + zoom photo" },
  { value: "zoom", label: "Zoom sur la photo" },
  { value: "grow", label: "Grossit" },
  { value: "shrink", label: "Rétrécit" },
  { value: "glow", label: "Lueur" },
  { value: "tilt", label: "S'incline" },
  { value: "brighten", label: "S'éclaircit" },
];
const WEIGHTS = [
  { value: "300", label: "Fin" },
  { value: "400", label: "Normal" },
  { value: "500", label: "Moyen" },
  { value: "600", label: "Demi-gras" },
  { value: "700", label: "Gras" },
  { value: "800", label: "Très gras" },
];
const RATIOS = [
  { value: "auto", label: "Libre" },
  { value: "1/1", label: "Carré" },
  { value: "4/5", label: "Portrait 4:5" },
  { value: "3/4", label: "Portrait 3:4" },
  { value: "9/16", label: "Story 9:16" },
  { value: "4/3", label: "Paysage 4:3" },
  { value: "3/2", label: "Paysage 3:2" },
  { value: "16/9", label: "Large 16:9" },
  { value: "21/9", label: "Très large 21:9" },
];

const TEXTUAL = new Set(["heading", "text", "button", "accordion"]);
const CONTAINERS = new Set(["section", "container"]);
const MEDIA = new Set(["image", "video", "lottie"]);

function plainOf(text: RichText | undefined) {
  return richToPlain(text ?? "");
}
function hasFormatting(text: RichText | undefined) {
  return Array.isArray(text) && text.some((r) => r.b || r.i || r.u || r.s || r.c || r.h);
}

export function NodeInspector({ id }: { id: string }) {
  const ed = useEditor();
  const [tab, setTab] = useState<"content" | "style" | "anim" | "pos">("content");
  const found = findNode(ed.content, id);
  if (!found) {
    return <p className="p-6 text-sm text-zinc-400">Cet élément n&apos;existe plus.</p>;
  }
  const node = found.node;
  const inCanvas = found.parent?.type === "canvas";
  const canvasMobile = inCanvas && ed.bp === "mobile" && !!(found.parent?.props as { mobileLayout?: boolean }).mobileLayout;
  const bp = ed.bp;
  const s = node.style ?? {};
  const m = node.mobile ?? {};
  const eff: StyleProps = bp === "mobile" ? { ...s, ...m } : s;
  const p = node.props as Record<string, unknown>;

  const setStyle = (patch: StyleProps) => ed.update((c) => patchStyle(c, id, patch, bp), `style:${id}:${bp}:${Object.keys(patch).join(",")}`);
  const setProps = (patch: Record<string, unknown>) => ed.update((c) => patchProps(c, id, patch), `props:${id}:${Object.keys(patch).join(",")}`);
  const setNode = (patch: Partial<Node>) => ed.update((c) => patchNode(c, id, patch), `node:${id}:${Object.keys(patch).join(",")}`);

  const tabs: { key: typeof tab; label: string }[] = [
    { key: "content", label: "Contenu" },
    { key: "style", label: "Style" },
    { key: "anim", label: "Animation" },
    ...(inCanvas ? [{ key: "pos" as const, label: "Position" }] : []),
  ];

  const actions = (
    <div className="flex items-center gap-1">
      {found.parent && (
        <IconBtn title="Sélectionner le bloc parent" onClick={() => ed.select({ kind: "node", id: found.parent!.id }, { scroll: true })}>
          <ArrowUpLeft size={15} />
        </IconBtn>
      )}
      <IconBtn title="Monter" onClick={() => ed.update((c) => moveSibling(c, id, -1))}>
        <ArrowUp size={15} />
      </IconBtn>
      <IconBtn title="Descendre" onClick={() => ed.update((c) => moveSibling(c, id, 1))}>
        <ArrowDown size={15} />
      </IconBtn>
      {!hasLocked(node) && (
        <>
          <IconBtn
            title="Dupliquer"
            onClick={() => {
              let newId: string | null = null;
              ed.update((c) => {
                const r = duplicate(c, id);
                newId = r.id;
                return r.content;
              });
              if (newId) ed.select({ kind: "node", id: newId });
            }}
          >
            <Copy size={15} />
          </IconBtn>
          <IconBtn
            title="Supprimer"
            danger
            onClick={() => {
              let next: string | null = null;
              ed.update((c) => {
                const r = deleteNode(c, id);
                next = r.next;
                return r.content;
              });
              ed.select(next ? { kind: "node", id: next } : null);
            }}
          >
            <Trash2 size={15} />
          </IconBtn>
        </>
      )}
    </div>
  );

  return (
    <InspectedNode.Provider value={node}>
    <div className="flex flex-col min-h-0 h-full">
      <div className="px-4 pt-3 pb-2 border-b border-zinc-100 space-y-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <EdIcon name={TYPE_ICONS[node.type]} size={16} />
          </span>
          <input
            value={node.name ?? ""}
            placeholder={TYPE_NAMES[node.type]}
            onChange={(e) => setNode({ name: e.target.value || undefined })}
            className="flex-1 min-w-0 h-8 px-2 -ml-1 rounded-md text-[15px] font-semibold text-zinc-900 bg-transparent hover:bg-zinc-50 focus:bg-white focus:ring-2 focus:ring-rose-100 outline-none"
            title="Renommer (pour vous repérer)"
          />
          {node.locked && <Lock size={14} className="text-zinc-400" aria-label="Ne peut pas être supprimé" />}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span
            title={bp === "mobile" ? "Vous modifiez la version téléphone" : "Vous modifiez la version ordinateur (et tablette)"}
            className={`inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-medium px-2 py-1 rounded-full ${bp === "mobile" ? "bg-sky-50 text-sky-700" : "bg-zinc-100 text-zinc-600"}`}
          >
            {bp === "mobile" ? <Smartphone size={12} /> : <Monitor size={12} />}
            {bp === "mobile" ? "Téléphone" : "Ordinateur"}
          </span>
          {actions}
        </div>
        <div className="flex gap-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`flex-1 h-8 rounded-lg text-[13px] font-medium ${tab === t.key ? "bg-zinc-900 text-white" : "text-zinc-500 hover:bg-zinc-100"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain">
        {bp === "mobile" && tab === "style" && (
          <p className="mx-4 mt-3 text-[11px] leading-snug text-sky-700 bg-sky-50 rounded-lg p-2.5">
            Ce que vous changez ici ne s&apos;applique qu&apos;aux téléphones. Les réglages marqués « téléphone » peuvent être remis comme sur ordinateur avec ↺.
          </p>
        )}

        {tab === "content" && <ContentTab node={node} p={p} setProps={setProps} setNode={setNode} setStyle={setStyle} eff={eff} />}

        {tab === "style" && (
          <>
            {(TEXTUAL.has(node.type) || CONTAINERS.has(node.type) || node.type === "icon" || node.type === "divider" || node.type === "products" || node.type === "brands") && (
              <Group title={node.type === "icon" || node.type === "divider" ? "Couleur" : "Texte"}>
                {node.type !== "icon" && node.type !== "divider" && (
                  <>
                    <SF k="fontFamily" label="Police">
                      <FontSelect value={eff.fontFamily} onChange={(v) => setStyle({ fontFamily: v })} />
                    </SF>
                    <div className="grid grid-cols-2 gap-2">
                      <SF k="fontSize" label="Taille">
                        <NumberInput value={eff.fontSize} onChange={(v) => setStyle({ fontSize: v })} min={8} max={200} unit="px" slider={false} />
                      </SF>
                      <SF k="fontWeight" label="Épaisseur">
                        <Select value={eff.fontWeight ? String(eff.fontWeight) : undefined} onChange={(v) => setStyle({ fontWeight: Number(v) })} options={WEIGHTS} />
                      </SF>
                    </div>
                  </>
                )}
                <SF k="color" label="Couleur du texte">
                  <ColorInput value={eff.color} onChange={(v) => setStyle({ color: v })} />
                </SF>
                {node.type !== "icon" && node.type !== "divider" && (
                  <>
                    <SF k="textAlign" label="Alignement">
                      <Segmented
                        value={eff.textAlign}
                        onChange={(v) => setStyle({ textAlign: v })}
                        options={[
                          { value: "left", icon: <AlignLeft size={15} />, title: "À gauche" },
                          { value: "center", icon: <AlignCenter size={15} />, title: "Centré" },
                          { value: "right", icon: <AlignRight size={15} />, title: "À droite" },
                          { value: "justify", icon: <AlignJustify size={15} />, title: "Justifié" },
                        ]}
                      />
                    </SF>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setStyle({ italic: !eff.italic || undefined })}
                        className={`flex-1 h-9 rounded-lg border text-sm italic ${eff.italic ? "border-rose-300 bg-rose-50 text-rose-700" : "border-zinc-200 text-zinc-600"}`}
                      >
                        Italique
                      </button>
                      <button
                        type="button"
                        onClick={() => setStyle({ underline: !eff.underline || undefined })}
                        className={`flex-1 h-9 rounded-lg border text-sm underline ${eff.underline ? "border-rose-300 bg-rose-50 text-rose-700" : "border-zinc-200 text-zinc-600"}`}
                      >
                        Souligné
                      </button>
                    </div>
                    <SF k="transform" label="Majuscules">
                      <Segmented
                        value={eff.transform ?? "none"}
                        onChange={(v) => setStyle({ transform: v === "none" ? undefined : v })}
                        options={[
                          { value: "none", label: "Normal" },
                          { value: "uppercase", label: "MAJ" },
                          { value: "lowercase", label: "min" },
                          { value: "capitalize", label: "Mot" },
                        ]}
                      />
                    </SF>
                    <div className="grid grid-cols-2 gap-2">
                      <SF k="lineHeight" label="Interligne">
                        <NumberInput value={eff.lineHeight} onChange={(v) => setStyle({ lineHeight: v })} min={0.6} max={3} step={0.05} slider={false} />
                      </SF>
                      <SF k="letterSpacing" label="Espacement lettres">
                        <NumberInput value={eff.letterSpacing} onChange={(v) => setStyle({ letterSpacing: v })} min={-5} max={30} step={0.5} unit="px" slider={false} placeholder="0" />
                      </SF>
                    </div>
                    <SF k="textShadow" label="Ombre du texte">
                      <Select
                        value={eff.textShadow ?? "none"}
                        onChange={(v) => setStyle({ textShadow: v === "none" ? undefined : v })}
                        options={[
                          { value: "none", label: "Aucune" },
                          { value: "soft", label: "Douce" },
                          { value: "strong", label: "Marquée" },
                          { value: "glow", label: "Lueur" },
                          { value: "outline", label: "Contour" },
                        ]}
                      />
                    </SF>
                  </>
                )}
              </Group>
            )}

            {CONTAINERS.has(node.type) && <LayoutGroup eff={eff} setStyle={setStyle} />}

            <Group title="Taille" defaultOpen={!TEXTUAL.has(node.type)}>
              <div className="grid grid-cols-1 gap-3">
                <SF k="width" label="Largeur">
                  <SizeInput value={eff.width} onChange={(v) => setStyle({ width: v })} />
                </SF>
                <SF k="maxWidth" label="Largeur maximum">
                  <SizeInput value={eff.maxWidth} onChange={(v) => setStyle({ maxWidth: v })} />
                </SF>
                <SF k="height" label="Hauteur">
                  <SizeInput value={eff.height} onChange={(v) => setStyle({ height: v })} />
                </SF>
                {(CONTAINERS.has(node.type) || node.type === "canvas") && (
                  <SF k="minHeight" label="Hauteur minimum">
                    <SizeInput value={eff.minHeight} onChange={(v) => setStyle({ minHeight: v })} />
                  </SF>
                )}
                {MEDIA.has(node.type) && (
                  <SF k="aspectRatio" label="Proportions">
                    <Select value={eff.aspectRatio ?? "auto"} onChange={(v) => setStyle({ aspectRatio: v === "auto" ? undefined : v })} options={RATIOS} />
                  </SF>
                )}
                {!inCanvas && found.parent && CONTAINERS.has(found.parent.type) && (
                  <SF k="grow" label="Remplir l'espace disponible" hint="Dans une rangée : l'élément prend toute la place restante (ex. un titre avec une ligne qui va jusqu'au lien)">
                    <Toggle checked={!!eff.grow} onChange={(v) => setStyle({ grow: v || undefined })} label={eff.grow ? "Oui" : "Non"} />
                  </SF>
                )}
                {!inCanvas && (
                  <SF k="align" label="Placement dans son bloc">
                    <Segmented
                      value={eff.align}
                      onChange={(v) => setStyle({ align: v })}
                      options={[
                        { value: "start", label: "Début" },
                        { value: "center", label: "Centre" },
                        { value: "end", label: "Fin" },
                        { value: "stretch", label: "Étiré" },
                      ]}
                    />
                  </SF>
                )}
              </div>
            </Group>

            <Group title="Fond" defaultOpen={CONTAINERS.has(node.type)}>
              <SF k="background" label="Arrière-plan">
                <BackgroundInput value={eff.background} onChange={(v) => setStyle({ background: v })} />
              </SF>
              <SF k="blur" label="Effet verre dépoli" hint="Floute ce qui se trouve derrière (avec un fond semi-transparent)">
                <NumberInput value={eff.blur} onChange={(v) => setStyle({ blur: v || undefined })} max={40} unit="px" placeholder="0" />
              </SF>
            </Group>

            <Group title="Marges" defaultOpen={CONTAINERS.has(node.type)}>
              <SF k="padding" label="Marge intérieure (espace dans le bloc)">
                <SpacingInput value={eff.padding} onChange={(v) => setStyle({ padding: v })} />
              </SF>
              <SF k="margin" label="Marge extérieure (espace autour)">
                <SpacingInput value={eff.margin} onChange={(v) => setStyle({ margin: v })} />
              </SF>
            </Group>

            <Group title="Bordure et coins" defaultOpen={false}>
              <SF k="radius" label="Coins arrondis">
                <NumberInput value={eff.radius} onChange={(v) => setStyle({ radius: v })} max={300} unit="px" placeholder="0" />
              </SF>
              <SF k="borderWidth" label="Épaisseur de la bordure">
                <NumberInput value={eff.borderWidth} onChange={(v) => setStyle({ borderWidth: v || undefined })} max={20} unit="px" placeholder="0" />
              </SF>
              {!!eff.borderWidth && (
                <>
                  <SF k="borderColor" label="Couleur de la bordure">
                    <ColorInput value={eff.borderColor} onChange={(v) => setStyle({ borderColor: v })} />
                  </SF>
                  <div className="grid grid-cols-2 gap-2">
                    <SF k="borderStyle" label="Style">
                      <Select
                        value={eff.borderStyle ?? "solid"}
                        onChange={(v) => setStyle({ borderStyle: v })}
                        options={[
                          { value: "solid", label: "Plein" },
                          { value: "dashed", label: "Tirets" },
                          { value: "dotted", label: "Points" },
                          { value: "double", label: "Double" },
                        ]}
                      />
                    </SF>
                    <SF k="borderSides" label="Côtés">
                      <Select
                        value={eff.borderSides ?? "all"}
                        onChange={(v) => setStyle({ borderSides: v })}
                        options={[
                          { value: "all", label: "Tous" },
                          { value: "top", label: "Haut" },
                          { value: "bottom", label: "Bas" },
                          { value: "y", label: "Haut et bas" },
                          { value: "left", label: "Gauche" },
                          { value: "right", label: "Droite" },
                          { value: "x", label: "Côtés" },
                        ]}
                      />
                    </SF>
                  </div>
                </>
              )}
            </Group>

            <Group title="Effets" defaultOpen={false}>
              <SF k="shadow" label="Ombre">
                <Select
                  value={eff.shadow ?? "none"}
                  onChange={(v) => setStyle({ shadow: v === "none" ? undefined : v })}
                  options={[
                    { value: "none", label: "Aucune" },
                    { value: "sm", label: "Légère" },
                    { value: "md", label: "Moyenne" },
                    { value: "lg", label: "Grande" },
                    { value: "xl", label: "Très grande" },
                    { value: "glow", label: "Lueur rose" },
                    { value: "inner", label: "Intérieure" },
                  ]}
                />
              </SF>
              <SF k="opacity" label="Opacité">
                <NumberInput value={eff.opacity ?? 100} onChange={(v) => setStyle({ opacity: v === undefined || v >= 100 ? undefined : v })} max={100} unit="%" />
              </SF>
              <SF k="rotate" label="Rotation">
                <NumberInput value={eff.rotate} onChange={(v) => setStyle({ rotate: v || undefined })} min={-180} max={180} unit="°" placeholder="0" />
              </SF>
              {!inCanvas && (
                <div className="grid grid-cols-2 gap-2">
                  <SF k="offsetX" label="Décaler →">
                    <NumberInput value={eff.offsetX} onChange={(v) => setStyle({ offsetX: v || undefined })} min={-500} max={500} unit="px" slider={false} placeholder="0" />
                  </SF>
                  <SF k="offsetY" label="Décaler ↓">
                    <NumberInput value={eff.offsetY} onChange={(v) => setStyle({ offsetY: v || undefined })} min={-500} max={500} unit="px" slider={false} placeholder="0" />
                  </SF>
                </div>
              )}
              <SF k="zIndex" label="Superposition (plus grand = devant)">
                <NumberInput value={eff.zIndex} onChange={(v) => setStyle({ zIndex: v })} min={-10} max={100} slider={false} placeholder="auto" />
              </SF>
            </Group>

            {MEDIA.has(node.type) && (
              <Group title="Photo : cadrage et filtres" defaultOpen={node.type === "image"}>
                {node.type !== "lottie" && (
                  <SF k="objectFit" label="Cadrage">
                    <Segmented
                      value={eff.objectFit ?? "cover"}
                      onChange={(v) => setStyle({ objectFit: v })}
                      options={[
                        { value: "cover", label: "Remplir" },
                        { value: "contain", label: "Entière" },
                        { value: "fill", label: "Étirer" },
                      ]}
                    />
                  </SF>
                )}
                {node.type !== "lottie" && (
                  <SF k="objectPosition" label="Point important de la photo">
                    <Select
                      value={eff.objectPosition ?? "center"}
                      onChange={(v) => setStyle({ objectPosition: v === "center" ? undefined : v })}
                      options={[
                        { value: "center", label: "Centre" },
                        { value: "top", label: "Haut" },
                        { value: "bottom", label: "Bas" },
                        { value: "left", label: "Gauche" },
                        { value: "right", label: "Droite" },
                      ]}
                    />
                  </SF>
                )}
                <SF k="brightness" label="Luminosité">
                  <NumberInput value={eff.brightness ?? 100} onChange={(v) => setStyle({ brightness: v === 100 ? undefined : v })} max={200} unit="%" />
                </SF>
                <SF k="contrast" label="Contraste">
                  <NumberInput value={eff.contrast ?? 100} onChange={(v) => setStyle({ contrast: v === 100 ? undefined : v })} max={200} unit="%" />
                </SF>
                <SF k="saturate" label="Couleurs vives">
                  <NumberInput value={eff.saturate ?? 100} onChange={(v) => setStyle({ saturate: v === 100 ? undefined : v })} max={200} unit="%" />
                </SF>
                <SF k="grayscale" label="Noir et blanc">
                  <NumberInput value={eff.grayscale ?? 0} onChange={(v) => setStyle({ grayscale: v || undefined })} max={100} unit="%" />
                </SF>
                <SF k="sepia" label="Effet vintage">
                  <NumberInput value={eff.sepia ?? 0} onChange={(v) => setStyle({ sepia: v || undefined })} max={100} unit="%" />
                </SF>
                <SF k="hueRotate" label="Changer la teinte">
                  <NumberInput value={eff.hueRotate ?? 0} onChange={(v) => setStyle({ hueRotate: v || undefined })} max={360} unit="°" />
                </SF>
                <SF k="blurImage" label="Flou">
                  <NumberInput value={eff.blurImage ?? 0} onChange={(v) => setStyle({ blurImage: v || undefined })} max={30} unit="px" />
                </SF>
              </Group>
            )}

            <Group title="Affichage" defaultOpen={false}>
              <Visibility node={node} />
            </Group>
          </>
        )}

        {tab === "anim" && <AnimationTab node={node} />}

        {tab === "pos" && inCanvas && <PositionTab node={node} mobile={canvasMobile} />}
      </div>
    </div>
    </InspectedNode.Provider>
  );
}

const InspectedNode = createContext<Node | null>(null);

/** A style field: shows when the phone has its own value, with a reset button. */
function SF({ k, label, children, hint }: { k: keyof StyleProps; label: string; children: ReactNode; hint?: string }) {
  const ed = useEditor();
  const node = useContext(InspectedNode);
  const override = ed.bp === "mobile" && node?.mobile?.[k] !== undefined;
  return (
    <Field
      label={label}
      hint={hint}
      badge={override ? "téléphone" : undefined}
      onReset={override && node ? () => ed.update((c) => patchStyle(c, node.id, { [k]: undefined }, "mobile")) : undefined}
    >
      {children}
    </Field>
  );
}

function IconBtn({ children, title, onClick, danger }: { children: ReactNode; title: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`w-8 h-8 rounded-lg flex items-center justify-center ${danger ? "text-zinc-500 hover:bg-red-50 hover:text-red-600" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"}`}
    >
      {children}
    </button>
  );
}

function LayoutGroup({ eff, setStyle }: { eff: StyleProps; setStyle: (p: StyleProps) => void }) {
  const grid = (eff.columns ?? 0) > 0;
  return (
    <Group title="Disposition des éléments">
      <Field label="Rangement">
        <Segmented
          value={grid ? "grid" : eff.direction === "row" ? "row" : "column"}
          onChange={(v) => {
            if (v === "grid") setStyle({ columns: eff.columns && eff.columns > 0 ? eff.columns : 3 });
            else setStyle({ columns: undefined, direction: v });
          }}
          options={[
            { value: "column", label: "Empilés" },
            { value: "row", label: "Côte à côte" },
            { value: "grid", label: "Grille" },
          ]}
        />
      </Field>
      {grid && (
        <SF k="columns" label="Nombre de colonnes">
          <NumberInput value={eff.columns} onChange={(v) => setStyle({ columns: v && v > 0 ? v : 1 })} min={1} max={8} />
        </SF>
      )}
      <SF k="gap" label="Espace entre les éléments">
        <NumberInput value={eff.gap} onChange={(v) => setStyle({ gap: v })} max={200} unit="px" placeholder="0" />
      </SF>
      <SF k="alignItems" label={eff.direction === "row" && !grid ? "Alignement vertical" : "Alignement horizontal"}>
        <Segmented
          value={eff.alignItems}
          onChange={(v) => setStyle({ alignItems: v })}
          options={[
            { value: "start", label: "Début" },
            { value: "center", label: "Centre" },
            { value: "end", label: "Fin" },
            { value: "stretch", label: "Étirés" },
          ]}
        />
      </SF>
      {!grid && (
        <SF k="justify" label="Répartition">
          <Select
            value={eff.justify ?? "start"}
            onChange={(v) => setStyle({ justify: v })}
            options={[
              { value: "start", label: "Au début" },
              { value: "center", label: "Au centre" },
              { value: "end", label: "À la fin" },
              { value: "between", label: "Espacés (bords)" },
              { value: "around", label: "Espacés (autour)" },
              { value: "evenly", label: "Espacés (égal)" },
            ]}
          />
        </SF>
      )}
      {eff.direction === "row" && !grid && (
        <Toggle checked={!!eff.wrap} onChange={(v) => setStyle({ wrap: v || undefined })} label="Passer à la ligne s'il manque de place" />
      )}
    </Group>
  );
}

function Visibility({ node }: { node: Node }) {
  const ed = useEditor();
  const desktopVisible = !node.style?.hidden;
  const mobileVisible = !(node.mobile?.hidden ?? node.style?.hidden);
  const setDesktop = (v: boolean) =>
    ed.update((c) => {
      let next = patchStyle(c, node.id, { hidden: v ? undefined : true }, "desktop");
      next = patchStyle(next, node.id, { hidden: mobileVisible ? (v ? undefined : false) : true }, "mobile");
      return next;
    });
  const setMobile = (v: boolean) =>
    ed.update((c) => patchStyle(c, node.id, { hidden: v ? (desktopVisible ? undefined : false) : true }, "mobile"));
  return (
    <div className="space-y-1">
      <Toggle checked={desktopVisible} onChange={setDesktop} label="Visible sur ordinateur" />
      <Toggle checked={mobileVisible} onChange={setMobile} label="Visible sur téléphone" />
      <p className="text-[11px] text-zinc-400 leading-snug">Un élément masqué reste visible (en transparence) dans l&apos;éditeur pour pouvoir le retrouver.</p>
    </div>
  );
}

function AnimationTab({ node }: { node: Node }) {
  const ed = useEditor();
  const a = node.anim ?? {};
  const set = (patch: Partial<Animation>) =>
    ed.update((c) => {
      const next: Animation = { ...a, ...patch };
      for (const k of Object.keys(next) as (keyof Animation)[]) if (next[k] === undefined || next[k] === "none") delete next[k];
      return patchNode(c, node.id, { anim: Object.keys(next).length ? next : undefined });
    }, `anim:${node.id}:${Object.keys(patch).join(",")}`);
  return (
    <>
      <Group title="À l'apparition">
        <Field label="Effet quand l'élément arrive à l'écran">
          <Select
            value={a.entrance ?? "none"}
            onChange={(v) => {
              set({ entrance: v });
              setTimeout(() => ed.replay(node.id), 120);
            }}
            options={ENTRANCES}
          />
        </Field>
        {a.entrance && a.entrance !== "none" && (
          <>
            <Field label="Durée">
              <NumberInput value={a.duration ?? 700} onChange={(v) => set({ duration: v })} min={100} max={4000} step={50} unit="ms" />
            </Field>
            <Field label="Délai avant de commencer">
              <NumberInput value={a.delay ?? 0} onChange={(v) => set({ delay: v || undefined })} max={5000} step={50} unit="ms" />
            </Field>
            <button type="button" onClick={() => ed.replay(node.id)} className="w-full h-9 rounded-lg border border-zinc-200 text-sm text-zinc-700 hover:bg-zinc-50 flex items-center justify-center gap-1.5">
              <Play size={14} /> Revoir l&apos;animation
            </button>
          </>
        )}
      </Group>
      <Group title="En continu">
        <Field label="Mouvement permanent">
          <Select value={a.loop ?? "none"} onChange={(v) => set({ loop: v })} options={LOOPS} />
        </Field>
        {a.loop && a.loop !== "none" && (
          <Field label="Vitesse (secondes par mouvement)">
            <NumberInput value={a.loopDuration ?? 3} onChange={(v) => set({ loopDuration: v })} min={0.3} max={30} step={0.1} unit="s" />
          </Field>
        )}
      </Group>
      <Group title="Au passage de la souris">
        <Field label="Effet au survol (ordinateur)">
          <Select value={a.hover ?? "none"} onChange={(v) => set({ hover: v })} options={HOVERS} />
        </Field>
      </Group>
    </>
  );
}

function PositionTab({ node, mobile }: { node: Node; mobile: boolean }) {
  const ed = useEditor();
  const pos: FreePos = (mobile ? node.mpos ?? node.pos : node.pos) ?? { x: 10, y: 10, w: 30 };
  const set = (patch: Partial<FreePos>) => ed.update((c) => setPos(c, node.id, { ...pos, ...patch }, mobile), `pos:${node.id}:${mobile}`);
  return (
    <Group title={mobile ? "Position sur téléphone" : "Position dans la composition"}>
      <p className="text-[12px] text-zinc-500 leading-snug">
        Le plus simple : faites glisser l&apos;élément directement sur la page, et tirez les poignées pour l&apos;agrandir. Ici, les valeurs sont en % de la composition.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Gauche (X)">
          <NumberInput value={pos.x} onChange={(v) => set({ x: v ?? 0 })} min={-50} max={150} step={0.5} unit="%" slider={false} />
        </Field>
        <Field label="Haut (Y)">
          <NumberInput value={pos.y} onChange={(v) => set({ y: v ?? 0 })} min={-50} max={150} step={0.5} unit="%" slider={false} />
        </Field>
        <Field label="Largeur">
          <NumberInput value={pos.w} onChange={(v) => set({ w: v ?? 10 })} min={1} max={200} step={0.5} unit="%" slider={false} />
        </Field>
        <Field label="Hauteur">
          <NumberInput value={pos.h} onChange={(v) => set({ h: v })} min={1} max={200} step={0.5} unit="%" slider={false} placeholder="auto" />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => set({ x: Math.round(((100 - pos.w) / 2) * 100) / 100 })} className="h-9 rounded-lg border border-zinc-200 text-[13px] text-zinc-700 hover:bg-zinc-50">
          Centrer ↔
        </button>
        <button
          type="button"
          onClick={() => {
            const h = pos.h;
            if (h !== undefined) set({ y: Math.round(((100 - h) / 2) * 100) / 100 });
          }}
          disabled={pos.h === undefined}
          className="h-9 rounded-lg border border-zinc-200 text-[13px] text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
        >
          Centrer ↕
        </button>
        <button type="button" onClick={() => ed.update((c) => patchStyle(c, node.id, { zIndex: (node.style?.zIndex ?? 1) + 1 }, "desktop"))} className="h-9 rounded-lg border border-zinc-200 text-[13px] text-zinc-700 hover:bg-zinc-50">
          Mettre devant
        </button>
        <button type="button" onClick={() => ed.update((c) => patchStyle(c, node.id, { zIndex: (node.style?.zIndex ?? 1) - 1 }, "desktop"))} className="h-9 rounded-lg border border-zinc-200 text-[13px] text-zinc-700 hover:bg-zinc-50">
          Mettre derrière
        </button>
      </div>
      {mobile && node.mpos && (
        <button type="button" onClick={() => ed.update((c) => patchNode(c, node.id, { mpos: undefined }))} className="w-full h-9 rounded-lg border border-zinc-200 text-[13px] text-zinc-700 hover:bg-zinc-50">
          Reprendre la position de l&apos;ordinateur
        </button>
      )}
    </Group>
  );
}

// ---------------------------------------------------------------------------
// Content tab
// ---------------------------------------------------------------------------

function ContentTab({
  node,
  p,
  setProps,
  setNode,
  setStyle,
  eff,
}: {
  node: Node;
  p: Record<string, unknown>;
  setProps: (patch: Record<string, unknown>) => void;
  setNode: (patch: Partial<Node>) => void;
  setStyle: (patch: StyleProps) => void;
  eff: StyleProps;
}) {
  const ed = useEditor();
  const linkGroup = (
    <Group title="Lien (quand on clique)" defaultOpen={!!node.link}>
      <LinkInput value={node.link} onChange={(v) => setNode({ link: v })} content={ed.content} />
    </Group>
  );
  const replaceMedia = (type: "image" | "video" | "lottie", label: string) => (
    <button
      type="button"
      onClick={() => ed.update((c) => convertMedia(c, node.id, type))}
      className="flex-1 h-9 rounded-lg border border-zinc-200 text-[12px] text-zinc-700 hover:bg-zinc-50"
    >
      {label}
    </button>
  );

  switch (node.type) {
    case "heading":
    case "text": {
      const text = p.text as RichText | undefined;
      return (
        <>
          <Group title="Texte">
            <p className="text-[12px] text-zinc-500 leading-snug">
              Astuce : double-cliquez sur le texte dans la page pour l&apos;écrire directement, et sélectionnez des mots pour les mettre en gras, en couleur…
            </p>
            <TextInput value={plainOf(text)} onChange={(v) => setProps({ text: v })} multiline rows={node.type === "heading" ? 2 : 5} />
            {hasFormatting(text) && (
              <p className="text-[11px] text-amber-700 bg-amber-50 rounded-lg p-2 leading-snug">
                Ce texte a une mise en forme (gras, couleurs…). La modifier ici l&apos;enlève : modifiez-le plutôt directement sur la page.
              </p>
            )}
            <p className="text-[11px] text-zinc-400 leading-snug">
              Mots magiques : {"{threshold}"} = seuil de livraison gratuite, {"{fee}"} = frais de livraison, {"{year}"} = année, {"{site}"} = nom du site.
            </p>
          </Group>
          {node.type === "heading" && (
            <Group title="Titre">
              <Field label="Importance (pour Google)">
                <Select
                  value={String(p.level ?? 2)}
                  onChange={(v) => setProps({ level: Number(v) })}
                  options={[
                    { value: "1", label: "Titre principal (H1)" },
                    { value: "2", label: "Titre de section (H2)" },
                    { value: "3", label: "Sous-titre (H3)" },
                    { value: "4", label: "Petit titre (H4)" },
                  ]}
                />
              </Field>
              <Field label="Décoration">
                <Segmented
                  value={p.decoration === "flourish" || p.decoration === "line" ? (p.decoration as string) : "none"}
                  onChange={(v) => setProps({ decoration: v === "none" ? undefined : v })}
                  options={[
                    { value: "none", label: "Aucune" },
                    { value: "line", label: "Titre ——" },
                    { value: "flourish", label: "Lignes ✦ ♡" },
                  ]}
                />
              </Field>
              {p.decoration === "line" && (
                <>
                  <Field label="Couleur de la ligne">
                    <ColorInput value={p.lineColor as string | undefined} onChange={(v) => setProps({ lineColor: v })} />
                  </Field>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Épaisseur">
                      <NumberInput value={Number(p.lineThickness) || 1} onChange={(v) => setProps({ lineThickness: v || undefined })} min={1} max={8} unit="px" slider={false} />
                    </Field>
                    <Field label="Espace avant la ligne">
                      <NumberInput value={p.lineGap as number | undefined} onChange={(v) => setProps({ lineGap: v })} max={120} unit="px" slider={false} placeholder="auto" />
                    </Field>
                  </div>
                </>
              )}
              {p.decoration === "flourish" && (
                <>
                  <Toggle checked={p.heart !== false} onChange={(v) => setProps({ heart: v })} label="Petit cœur après le titre" />
                  <Field label="Couleur des étoiles">
                    <ColorInput value={p.starColor as string | undefined} onChange={(v) => setProps({ starColor: v })} />
                  </Field>
                  <Field label="Couleur des lignes">
                    <ColorInput value={p.lineColor as string | undefined} onChange={(v) => setProps({ lineColor: v })} />
                  </Field>
                </>
              )}
            </Group>
          )}
          {linkGroup}
        </>
      );
    }
    case "image":
      return (
        <>
          <Group title="Image">
            <MediaInput kind="image" value={p.src as string} onChange={(v) => setProps({ src: v })} />
            <Field label="Image différente sur téléphone (facultatif)">
              <MediaInput kind="image" value={(p.mobileSrc as string) || ""} onChange={(v) => setProps({ mobileSrc: v || undefined })} />
            </Field>
            <Field label="Description (pour Google et l'accessibilité)">
              <TextInput value={(p.alt as string) ?? ""} onChange={(v) => setProps({ alt: v })} placeholder="Ex. : Rouge à lèvres rose" />
            </Field>
          </Group>
          <Group title="Remplacer par…" defaultOpen={false}>
            <div className="flex gap-2">
              {replaceMedia("lottie", "Une animation")}
              {replaceMedia("video", "Une vidéo")}
            </div>
          </Group>
          {linkGroup}
        </>
      );
    case "video":
      return (
        <>
          <Group title="Vidéo">
            <MediaInput kind="video" value={p.src as string} onChange={(v) => setProps({ src: v })} />
            <Field label="Image affichée avant la lecture (facultatif)">
              <MediaInput kind="image" value={(p.poster as string) || ""} onChange={(v) => setProps({ poster: v || undefined })} />
            </Field>
            <Toggle checked={!!p.autoplay} onChange={(v) => setProps({ autoplay: v, muted: v ? true : p.muted })} label="Lecture automatique (sans le son)" />
            <Toggle checked={!!p.loop} onChange={(v) => setProps({ loop: v })} label="En boucle" />
            <Toggle checked={!!p.muted} onChange={(v) => setProps({ muted: v })} label="Sans le son" />
            <Toggle checked={p.controls !== false} onChange={(v) => setProps({ controls: v })} label="Afficher les boutons lecture / pause" />
          </Group>
          <Group title="Remplacer par…" defaultOpen={false}>
            <div className="flex gap-2">
              {replaceMedia("image", "Une image")}
              {replaceMedia("lottie", "Une animation")}
            </div>
          </Group>
        </>
      );
    case "lottie":
      return (
        <>
          <Group title="Animation">
            <MediaInput kind="lottie" value={p.src as string} onChange={(v) => setProps({ src: v })} />
            <Toggle checked={p.loop !== false} onChange={(v) => setProps({ loop: v })} label="En boucle" />
            <Field label="Vitesse">
              <NumberInput value={Number(p.speed) || 1} onChange={(v) => setProps({ speed: v ?? 1 })} min={0.1} max={4} step={0.1} unit="×" />
            </Field>
          </Group>
          <Group title="Remplacer par…" defaultOpen={false}>
            <div className="flex gap-2">
              {replaceMedia("image", "Une image")}
              {replaceMedia("video", "Une vidéo")}
            </div>
          </Group>
          {linkGroup}
        </>
      );
    case "button":
      return (
        <>
          <Group title="Bouton">
            <Field label="Texte du bouton">
              <TextInput value={String(p.label ?? "")} onChange={(v) => setProps({ label: v })} />
            </Field>
            <Field label="Apparence">
              <Segmented
                value={String(p.variant ?? "solid") as "solid"}
                onChange={(v) => setProps({ variant: v })}
                options={[
                  { value: "solid", label: "Plein" },
                  { value: "outline", label: "Contour" },
                  { value: "ghost", label: "Discret" },
                  { value: "link", label: "Lien" },
                ]}
              />
            </Field>
            <Field label="Icône">
              <IconSelect value={(p.icon as string) || ""} onChange={(v) => setProps({ icon: v })} allowNone />
            </Field>
            {!!p.icon && (
              <div className="grid grid-cols-2 gap-2">
                <Field label="Côté">
                  <Segmented
                    value={p.iconPosition === "right" ? "right" : "left"}
                    onChange={(v) => setProps({ iconPosition: v })}
                    options={[
                      { value: "left", label: "Avant" },
                      { value: "right", label: "Après" },
                    ]}
                  />
                </Field>
                <Field label="Taille">
                  <NumberInput value={Number(p.iconSize) || 18} onChange={(v) => setProps({ iconSize: v })} min={8} max={64} unit="px" slider={false} />
                </Field>
              </div>
            )}
          </Group>
          <Group title="Au survol" defaultOpen={false}>
            <Field label="Fond au survol">
              <ColorInput value={p.hoverBg as string | undefined} onChange={(v) => setProps({ hoverBg: v })} />
            </Field>
            <Field label="Texte au survol">
              <ColorInput value={p.hoverColor as string | undefined} onChange={(v) => setProps({ hoverColor: v })} />
            </Field>
          </Group>
          {linkGroup}
        </>
      );
    case "icon":
      return (
        <>
          <Group title="Icône">
            <Field label="Dessin">
              <IconSelect value={(p.icon as string) || "heart"} onChange={(v) => setProps({ icon: v })} />
            </Field>
            <Field label="Taille">
              <NumberInput value={Number(p.size) || 24} onChange={(v) => setProps({ size: v })} min={8} max={400} unit="px" />
            </Field>
            <Field label="Épaisseur du trait">
              <NumberInput value={Number(p.strokeWidth) || 2} onChange={(v) => setProps({ strokeWidth: v })} min={0.5} max={4} step={0.25} slider />
            </Field>
            <Toggle checked={!!p.filled} onChange={(v) => setProps({ filled: v })} label="Remplie" />
          </Group>
          {linkGroup}
        </>
      );
    case "spacer":
      return (
        <Group title="Espace">
          <Field label="Hauteur de l'espace">
            <NumberInput
              value={parseInt(eff.height ?? "40", 10) || 40}
              onChange={(v) => setStyle({ height: `${v ?? 40}px` })}
              max={600}
              unit="px"
            />
          </Field>
        </Group>
      );
    case "divider":
      return (
        <Group title="Séparateur">
          <Field label="Symbole au milieu (facultatif)">
            <TextInput value={String(p.symbol ?? "")} onChange={(v) => setProps({ symbol: v })} placeholder="✦  ♡  ❀  •" />
          </Field>
          <Field label="Épaisseur du trait">
            <NumberInput value={Number(p.thickness) || 1} onChange={(v) => setProps({ thickness: v })} min={1} max={12} unit="px" />
          </Field>
          <Field label="Style du trait">
            <Segmented
              value={String(p.lineStyle ?? "solid") as "solid"}
              onChange={(v) => setProps({ lineStyle: v })}
              options={[
                { value: "solid", label: "Plein" },
                { value: "dashed", label: "Tirets" },
                { value: "dotted", label: "Points" },
              ]}
            />
          </Field>
          <Field label="Couleur du trait">
            <ColorInput value={p.lineColor as string | undefined} onChange={(v) => setProps({ lineColor: v })} />
          </Field>
        </Group>
      );
    case "accordion":
      return <AccordionEditor node={node} setProps={setProps} />;
    case "brands":
      return (
        <Group title="Marques">
          <p className="text-[12px] text-zinc-600 bg-zinc-50 rounded-lg p-2.5 leading-snug">
            Les marques viennent des produits : celles qui en ont le plus passent en premier. Un clic montre les produits de la marque.
          </p>
          <Field label="Nombre de marques affichées" hint="un lien montre les autres">
            <NumberInput value={Number(p.limit) || 8} onChange={(v) => setProps({ limit: v || 8 })} min={2} max={40} />
          </Field>
          <Toggle checked={p.showCount !== false} onChange={(v) => setProps({ showCount: v })} label="Afficher le nombre de produits" />
        </Group>
      );
    case "products":
      return <ProductsEditor node={node} p={p} setProps={setProps} />;
    case "slider":
      return <SliderEditor node={node} p={p} setProps={setProps} />;
    case "canvas":
      return (
        <Group title="Composition libre">
          <p className="text-[12px] text-zinc-500 leading-snug">
            Ajoutez des éléments dedans (bouton « Ajouter »), puis faites-les glisser où vous voulez sur la page. Tirez les poignées pour changer leur taille.
          </p>
          <button
            type="button"
            onClick={() => ed.openPanel("add")}
            className="w-full h-10 rounded-lg bg-rose-600 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus size={16} /> Ajouter un élément dedans
          </button>
          <Field label="Hauteur (sur ordinateur)" hint="Pour une largeur de 1200 px ; elle s'adapte aux autres écrans.">
            <NumberInput value={Number(p.height) || 500} onChange={(v) => setProps({ height: v })} min={100} max={2000} unit="px" />
          </Field>
          <Field label="Largeur maximum">
            <NumberInput value={Number(p.maxWidth) || 0} onChange={(v) => setProps({ maxWidth: v || 0 })} max={2400} unit="px" placeholder="tout" />
          </Field>
          <Toggle
            checked={!!p.mobileLayout}
            onChange={(v) => setProps({ mobileLayout: v })}
            label="Disposition différente sur téléphone"
          />
          <p className="text-[11px] text-zinc-400 leading-snug">
            Désactivé : sur téléphone, la composition est simplement réduite. Activé : passez en mode téléphone et placez les éléments autrement.
          </p>
          {!!p.mobileLayout && (
            <Field label="Hauteur sur téléphone">
              <NumberInput value={Number(p.mobileHeight) || 640} onChange={(v) => setProps({ mobileHeight: v })} min={100} max={3000} unit="px" />
            </Field>
          )}
        </Group>
      );
    case "section":
    case "container":
      return (
        <>
          <Group title={node.type === "section" ? "Section" : "Boîte"}>
            {node.type === "section" && (
              <>
                <Field label="Largeur du contenu" hint="0 = toute la largeur de l'écran">
                  <NumberInput value={Number(p.contentWidth) || 0} onChange={(v) => setProps({ contentWidth: v || 0 })} max={2000} step={10} unit="px" placeholder="0" />
                </Field>
                <Field label="Nom d'ancre (pour un lien vers cette section)" hint="Ex. : promo → lien « /#promo »">
                  <TextInput value={String(p.anchor ?? "")} onChange={(v) => setProps({ anchor: v.replace(/[^a-z0-9-]/gi, "").toLowerCase() || undefined })} placeholder="promo" />
                </Field>
              </>
            )}
            <button
              type="button"
              onClick={() => ed.openPanel("add")}
              className="w-full h-10 rounded-lg bg-rose-600 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
            >
              <Plus size={16} /> Ajouter un élément dedans
            </button>
            <p className="text-[11px] text-zinc-400 leading-snug">Les couleurs, le fond et la disposition se règlent dans l&apos;onglet « Style ».</p>
          </Group>
          {linkGroup}
        </>
      );
    default:
      return <p className="p-4 text-sm text-zinc-400">Rien à régler ici.</p>;
  }
}

function AccordionEditor({ node, setProps }: { node: Node; setProps: (p: Record<string, unknown>) => void }) {
  const items = (Array.isArray(node.props.items) ? node.props.items : []) as { q: string; a: RichText }[];
  const set = (next: typeof items) => setProps({ items: next });
  return (
    <Group title="Questions et réponses">
      {items.map((it, i) => (
        <div key={i} className="rounded-xl border border-zinc-200 p-3 space-y-2 bg-zinc-50/50">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-zinc-400">Question {i + 1}</span>
            <div className="flex">
              <button type="button" className="w-7 h-7 text-zinc-400 hover:text-zinc-800 disabled:opacity-30" disabled={i === 0} onClick={() => { const n = [...items]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set(n); }} aria-label="Monter">
                <ArrowUp size={14} className="mx-auto" />
              </button>
              <button type="button" className="w-7 h-7 text-zinc-400 hover:text-zinc-800 disabled:opacity-30" disabled={i === items.length - 1} onClick={() => { const n = [...items]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; set(n); }} aria-label="Descendre">
                <ArrowDown size={14} className="mx-auto" />
              </button>
              <button type="button" className="w-7 h-7 text-zinc-400 hover:text-red-600" onClick={() => set(items.filter((_, j) => j !== i))} aria-label="Supprimer">
                <Trash2 size={14} className="mx-auto" />
              </button>
            </div>
          </div>
          <TextInput value={it.q} onChange={(v) => set(items.map((x, j) => (j === i ? { ...x, q: v } : x)))} placeholder="Question" />
          <TextInput value={plainOf(it.a)} onChange={(v) => set(items.map((x, j) => (j === i ? { ...x, a: v } : x)))} placeholder="Réponse" multiline rows={3} />
        </div>
      ))}
      <button type="button" onClick={() => set([...items, { q: "Nouvelle question ?", a: "La réponse." }])} className="w-full h-9 rounded-lg border border-dashed border-zinc-300 text-sm text-zinc-600 hover:bg-zinc-50">
        + Ajouter une question
      </button>
    </Group>
  );
}

function ProductsEditor({ node, p, setProps }: { node: Node; p: Record<string, unknown>; setProps: (p: Record<string, unknown>) => void }) {
  const ed = useEditor();
  const isCatalog = p.source === "catalog";
  return (
    <Group title="Produits">
      {isCatalog ? (
        <p className="text-[12px] text-zinc-600 bg-zinc-50 rounded-lg p-2.5 leading-snug">
          C&apos;est le <b>catalogue principal</b> : il affiche tous les produits et suit la catégorie et la recherche choisies. Les produits se gèrent dans
          l&apos;administration (page « Products »).
        </p>
      ) : (
        <>
          <Field label="Quels produits ?">
            <Select
              value={String(p.source ?? "bestsellers")}
              onChange={(v) => setProps({ source: v })}
              options={[
                { value: "bestsellers", label: "Les best-sellers" },
                { value: "new", label: "Les nouveautés" },
                { value: "sale", label: "Les promotions" },
                { value: "under", label: "Les petits prix" },
                { value: "category", label: "Une catégorie" },
                { value: "all", label: "Tous les produits" },
              ]}
            />
          </Field>
          <Field label="Présentation">
            <Select
              value={String(p.layout ?? "grid")}
              onChange={(v) => setProps({ layout: v })}
              options={[
                { value: "grid", label: "Grille" },
                { value: "row", label: "Rangée qui glisse" },
              ]}
            />
          </Field>
          {p.source === "under" && (
            <Field label="Moins de" hint="prix en dollars">
              <NumberInput value={Number(p.maxPrice) || 10} onChange={(v) => setProps({ maxPrice: v || 10 })} min={1} max={200} />
            </Field>
          )}
          {p.source === "category" && (
            <Field label="Catégorie">
              <Select
                value={String(p.category || ed.content.settings.categories[0] || "")}
                onChange={(v) => setProps({ category: v })}
                options={ed.content.settings.categories.map((c) => ({ value: c, label: c }))}
              />
            </Field>
          )}
          <Field label="Nombre maximum" hint="0 = tous">
            <NumberInput value={Number(p.limit) || 0} onChange={(v) => setProps({ limit: v || 0 })} max={60} placeholder="tous" />
          </Field>
          {Number(p.limit) > 0 && p.source !== "all" && (
            <Toggle checked={!!p.fill} onChange={(v) => setProps({ fill: v || undefined })} label="S'il en manque, compléter avec d'autres produits" />
          )}
        </>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Field label="Colonnes ordinateur">
          <NumberInput value={Number(p.columnsDesktop) || 4} onChange={(v) => setProps({ columnsDesktop: v })} min={1} max={6} slider={false} />
        </Field>
        <Field label="Colonnes téléphone">
          <NumberInput value={Number(p.columnsMobile) || 2} onChange={(v) => setProps({ columnsMobile: v })} min={1} max={3} slider={false} />
        </Field>
      </div>
      <Field label="Espace entre les produits">
        <NumberInput value={Number(p.gap ?? 12)} onChange={(v) => setProps({ gap: v ?? 12 })} max={60} unit="px" />
      </Field>
      {isCatalog && <Toggle checked={p.showCount !== false} onChange={(v) => setProps({ showCount: v })} label="Afficher le nombre de produits" />}
      <p className="text-[11px] text-zinc-400 leading-snug">L&apos;apparence des fiches produit (coins, couleurs, étoiles…) se règle dans « Réglages » → « Fiches produit ».</p>
      {node.locked && <p className="text-[11px] text-zinc-400">Ce bloc ne peut pas être supprimé.</p>}
    </Group>
  );
}

function SliderEditor({ node, p, setProps }: { node: Node; p: Record<string, unknown>; setProps: (p: Record<string, unknown>) => void }) {
  const ed = useEditor();
  const slides = node.children ?? [];
  const addSlide = () =>
    ed.openMedia("image", (url) =>
      ed.update((c) =>
        patchNode(c, node.id, {
          children: [
            ...(findNode(c, node.id)?.node.children ?? []),
            { id: `n${Math.random().toString(36).slice(2, 12)}`, type: "image", name: `Diapositive ${slides.length + 1}`, props: { src: url, alt: "" }, style: { objectFit: "cover" } },
          ],
        })
      )
    );
  const move = (i: number, d: -1 | 1) =>
    ed.update((c) => {
      const kids = [...(findNode(c, node.id)?.node.children ?? [])];
      const j = i + d;
      if (j < 0 || j >= kids.length) return c;
      [kids[i], kids[j]] = [kids[j], kids[i]];
      return patchNode(c, node.id, { children: kids });
    });
  return (
    <>
      <Group title="Diapositives">
        <div className="space-y-2">
          {slides.map((sl, i) => {
            const src = sl.type === "image" ? String(sl.props.src || "") : "";
            return (
              <div key={sl.id} className="flex items-center gap-2 rounded-xl border border-zinc-200 p-1.5">
                <button type="button" onClick={() => ed.select({ kind: "node", id: sl.id }, { scroll: true })} className="w-16 h-11 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {src ? <img src={src} alt="" className="w-full h-full object-cover" /> : <span className="text-[10px] text-zinc-400">{TYPE_NAMES[sl.type]}</span>}
                </button>
                <span className="flex-1 text-[13px] text-zinc-700 truncate">{sl.name || `Diapositive ${i + 1}`}</span>
                <button type="button" className="w-7 h-7 text-zinc-400 hover:text-zinc-800 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Avant">
                  <ArrowUp size={14} className="mx-auto" />
                </button>
                <button type="button" className="w-7 h-7 text-zinc-400 hover:text-zinc-800 disabled:opacity-30" disabled={i === slides.length - 1} onClick={() => move(i, 1)} aria-label="Après">
                  <ArrowDown size={14} className="mx-auto" />
                </button>
                <button
                  type="button"
                  className="w-7 h-7 text-zinc-400 hover:text-red-600"
                  onClick={() => ed.update((c) => patchNode(c, node.id, { children: (findNode(c, node.id)?.node.children ?? []).filter((x) => x.id !== sl.id) }))}
                  aria-label="Supprimer"
                >
                  <Trash2 size={14} className="mx-auto" />
                </button>
              </div>
            );
          })}
        </div>
        <button type="button" onClick={addSlide} className="w-full h-9 rounded-lg border border-dashed border-zinc-300 text-sm text-zinc-600 hover:bg-zinc-50">
          + Ajouter une image
        </button>
        <p className="text-[11px] text-zinc-400 leading-snug">Cliquez sur une diapositive pour changer son image, son lien ou y mettre une animation.</p>
      </Group>
      <Group title="Défilement">
        <Field label="Changement automatique" hint="0 = pas de défilement automatique">
          <NumberInput value={Number(p.autoplay) || 0} onChange={(v) => setProps({ autoplay: v || 0 })} max={30} unit="s" placeholder="0" />
        </Field>
        <Field label="Transition">
          <Segmented
            value={p.effect === "slide" ? "slide" : "fade"}
            onChange={(v) => setProps({ effect: v })}
            options={[
              { value: "fade", label: "Fondu" },
              { value: "slide", label: "Glissement" },
            ]}
          />
        </Field>
        <Toggle checked={p.arrows !== false} onChange={(v) => setProps({ arrows: v })} label="Flèches" />
        <Toggle checked={p.dots !== false} onChange={(v) => setProps({ dots: v })} label="Petits points" />
      </Group>
      <Group title="Format">
        <Field label="Proportions sur ordinateur" hint="Largeur / hauteur, ex. 16/7">
          <TextInput value={String(p.ratio ?? "")} onChange={(v) => setProps({ ratio: v })} placeholder="16/7" />
        </Field>
        <Field label="Proportions sur téléphone" hint="Vide = comme sur ordinateur">
          <TextInput value={String(p.mobileRatio ?? "")} onChange={(v) => setProps({ mobileRatio: v })} placeholder="4/5" />
        </Field>
      </Group>
    </>
  );
}
