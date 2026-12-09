"use client";

import {
  AlignLeft,
  Code,
  Columns2,
  Columns3,
  GalleryHorizontal,
  Image as ImageIcon,
  Images,
  LayoutGrid,
  LayoutPanelLeft,
  List,
  Megaphone,
  MousePointerClick,
  Move,
  MoveVertical,
  PanelTop,
  Square,
  SquareDashed,
  Type,
  Video,
  type LucideIcon,
} from "lucide-react";
import { SiteIcon } from "@/lib/site/icons";

const EXTRA: Record<string, LucideIcon> = {
  type: Type,
  "align-left": AlignLeft,
  image: ImageIcon,
  images: Images,
  video: Video,
  "mouse-pointer-click": MousePointerClick,
  "move-vertical": MoveVertical,
  list: List,
  square: Square,
  "square-dashed": SquareDashed,
  "columns-2": Columns2,
  "columns-3": Columns3,
  "gallery-horizontal": GalleryHorizontal,
  move: Move,
  "panel-top": PanelTop,
  "layout-panel-left": LayoutPanelLeft,
  "layout-grid": LayoutGrid,
  megaphone: Megaphone,
  code: Code,
};

/** Icons of the editor UI (falls back to the site icon set). */
export function EdIcon({ name, size = 18, className, strokeWidth = 1.75 }: { name: string; size?: number; className?: string; strokeWidth?: number }) {
  const Icon = EXTRA[name];
  if (Icon) return <Icon size={size} className={className} strokeWidth={strokeWidth} aria-hidden />;
  return <SiteIcon name={name} size={size} className={className} strokeWidth={strokeWidth} />;
}
