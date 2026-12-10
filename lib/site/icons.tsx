import {
  ArrowLeft,
  ArrowRight,
  Award,
  BadgePercent,
  Banknote,
  Bell,
  Bookmark,
  Brush,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Clock,
  CreditCard,
  Crown,
  Droplet,
  Facebook,
  Flower,
  Flower2,
  Gem,
  Gift,
  Globe,
  Heart,
  House,
  Info,
  Instagram,
  Leaf,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Moon,
  Music,
  Package,
  Palette,
  Percent,
  Phone,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Smile,
  Sparkles,
  Star,
  Store,
  Sun,
  Tag,
  ThumbsUp,
  Truck,
  User,
  Users,
  WandSparkles,
  X,
  Youtube,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";

type BrandProps = { size?: number; className?: string; style?: CSSProperties };

export function WhatsAppGlyph({ size = 20, className, style }: BrandProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} style={style} fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export function TikTokGlyph({ size = 20, className, style }: BrandProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} style={style} fill="currentColor" aria-hidden>
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.84-.1z" />
    </svg>
  );
}

const LUCIDE: Record<string, { icon: LucideIcon; label: string }> = {
  heart: { icon: Heart, label: "Cœur" },
  star: { icon: Star, label: "Étoile" },
  sparkles: { icon: Sparkles, label: "Étincelles" },
  "wand-sparkles": { icon: WandSparkles, label: "Baguette magique" },
  gem: { icon: Gem, label: "Diamant" },
  crown: { icon: Crown, label: "Couronne" },
  flower: { icon: Flower, label: "Fleur" },
  "flower-2": { icon: Flower2, label: "Fleur 2" },
  leaf: { icon: Leaf, label: "Feuille" },
  droplet: { icon: Droplet, label: "Goutte" },
  sun: { icon: Sun, label: "Soleil" },
  moon: { icon: Moon, label: "Lune" },
  palette: { icon: Palette, label: "Palette" },
  brush: { icon: Brush, label: "Pinceau" },
  scissors: { icon: Scissors, label: "Ciseaux" },
  smile: { icon: Smile, label: "Sourire" },
  "thumbs-up": { icon: ThumbsUp, label: "Pouce" },
  gift: { icon: Gift, label: "Cadeau" },
  "shopping-bag": { icon: ShoppingBag, label: "Sac" },
  "shopping-cart": { icon: ShoppingCart, label: "Panier" },
  store: { icon: Store, label: "Boutique" },
  tag: { icon: Tag, label: "Étiquette" },
  percent: { icon: Percent, label: "Pourcentage" },
  "badge-percent": { icon: BadgePercent, label: "Promo" },
  truck: { icon: Truck, label: "Livraison" },
  package: { icon: Package, label: "Colis" },
  banknote: { icon: Banknote, label: "Billet" },
  "credit-card": { icon: CreditCard, label: "Carte" },
  "rotate-ccw": { icon: RotateCcw, label: "Retour" },
  zap: { icon: Zap, label: "Éclair" },
  award: { icon: Award, label: "Récompense" },
  "shield-check": { icon: ShieldCheck, label: "Sécurité" },
  check: { icon: Check, label: "Coche" },
  "circle-check": { icon: CircleCheck, label: "Validé" },
  info: { icon: Info, label: "Info" },
  clock: { icon: Clock, label: "Horloge" },
  calendar: { icon: Calendar, label: "Calendrier" },
  bell: { icon: Bell, label: "Cloche" },
  bookmark: { icon: Bookmark, label: "Favori" },
  "message-circle": { icon: MessageCircle, label: "Message" },
  send: { icon: Send, label: "Envoyer" },
  phone: { icon: Phone, label: "Téléphone" },
  mail: { icon: Mail, label: "E-mail" },
  "map-pin": { icon: MapPin, label: "Adresse" },
  globe: { icon: Globe, label: "Web" },
  users: { icon: Users, label: "Communauté" },
  user: { icon: User, label: "Personne" },
  camera: { icon: Camera, label: "Appareil photo" },
  play: { icon: Play, label: "Lecture" },
  music: { icon: Music, label: "Musique" },
  instagram: { icon: Instagram, label: "Instagram" },
  facebook: { icon: Facebook, label: "Facebook" },
  youtube: { icon: Youtube, label: "YouTube" },
  home: { icon: House, label: "Maison" },
  search: { icon: Search, label: "Recherche" },
  menu: { icon: Menu, label: "Menu" },
  lock: { icon: Lock, label: "Cadenas" },
  "arrow-right": { icon: ArrowRight, label: "Flèche droite" },
  "arrow-left": { icon: ArrowLeft, label: "Flèche gauche" },
  "chevron-right": { icon: ChevronRight, label: "Chevron" },
  "chevron-down": { icon: ChevronDown, label: "Chevron bas" },
  plus: { icon: Plus, label: "Plus" },
  minus: { icon: Minus, label: "Moins" },
  x: { icon: X, label: "Croix" },
};

export const ICON_CHOICES: { name: string; label: string }[] = [
  { name: "whatsapp", label: "WhatsApp" },
  { name: "tiktok", label: "TikTok" },
  ...Object.entries(LUCIDE).map(([name, v]) => ({ name, label: v.label })),
];

export function SiteIcon({
  name,
  size = 20,
  strokeWidth = 2,
  filled = false,
  className,
  style,
}: {
  name: string;
  size?: number;
  strokeWidth?: number;
  filled?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  if (name === "whatsapp") return <WhatsAppGlyph size={size} className={className} style={style} />;
  if (name === "tiktok") return <TikTokGlyph size={size} className={className} style={style} />;
  const entry = LUCIDE[name];
  if (!entry) return null;
  const Icon = entry.icon;
  return (
    <Icon
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      style={style}
      fill={filled ? "currentColor" : "none"}
      aria-hidden
    />
  );
}
