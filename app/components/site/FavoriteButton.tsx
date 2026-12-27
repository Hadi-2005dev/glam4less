"use client";

import { Heart } from "lucide-react";
import { toggleFavorite, useFavorites } from "@/lib/favorites";
import { useSite } from "./SiteProvider";

export function FavoriteButton({ id, className = "", size = 17 }: { id: string; className?: string; size?: number }) {
  const { t } = useSite();
  const active = useFavorites().includes(id);
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={t(active ? "favorites.remove" : "favorites.add")}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(id);
      }}
      className={`flex items-center justify-center rounded-full transition-transform active:scale-90 ${className}`}
    >
      <Heart size={size} strokeWidth={1.7} className={active ? "fill-glam-accent text-glam-accent" : "text-foreground"} />
    </button>
  );
}
