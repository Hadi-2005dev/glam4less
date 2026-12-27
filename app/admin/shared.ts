import { createClient } from "@/lib/supabase/client";

export const supabase = createClient();

export type ProductVariant = {
  name: string;
  image_url: string | null;
  stock: number;
};

export type Product = {
  id: string;
  title: string;
  description: string;
  price: number;
  original_price: number | null;
  rating: number;
  reviews_count: number;
  category: string;
  image_url: string;
  stock: number;
  is_new: boolean;
  is_bestseller: boolean;
  variants?: ProductVariant[] | null;
  /** Brand for Google; empty = read from the product name */
  brand?: string | null;
  /** Other photos, after image_url (supabase/products-photos.sql) */
  images?: string[] | null;
};

export type OrderItem = {
  id: string;
  title: string;
  price: number;
  quantity: number;
  variant?: string | null;
};

export type Order = {
  id: string;
  customer_name: string;
  customer_phone: string;
  address: string;
  notes: string | null;
  items: OrderItem[];
  total: number;
  status: string;
  created_at: string;
};

export type PageView = {
  id: string;
  path: string;
  created_at: string;
};

export const FALLBACK_CATEGORIES = ["Lips", "Eyes", "Face", "Skincare", "Sets", "Body Mist", "Perfumes", "Body Care"];
export const ORDER_STATUSES = ["pending", "confirmed", "delivered", "cancelled"];
export const LOW_STOCK = 2;

export function money(n: number) {
  return `$${(Number(n) || 0).toFixed(2)}`;
}

export function rowId() {
  return Math.random().toString(36).slice(2, 10);
}

/** Total stock: with shades it is the sum of the shades. */
export function stockOf(p: Product) {
  return p.variants?.length ? p.variants.reduce((s, v) => s + (Number(v.stock) || 0), 0) : Number(p.stock) || 0;
}

/**
 * A starting name from a photo's file name: "ruby-red_matte.JPG" -> "Ruby red matte".
 * Camera names (IMG_1234, PXL_2024…, Screenshot…) give nothing: better an empty field.
 */
export function nameFromFile(fileName: string) {
  const base = fileName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  if (!base || /^(img|image|photo|dsc|dcim|pxl|screenshot|capture|whatsapp|wa|snapchat|fullsizerender|\d)/i.test(base)) return "";
  return base.charAt(0).toUpperCase() + base.slice(1);
}

/**
 * Phone photos are often 3-8 MB: shrink them (max 1600 px) before sending, so an
 * upload takes a second instead of half a minute. Falls back to the original file.
 */
export async function shrinkImage(file: File, max = 1600): Promise<File> {
  if (!file.type.startsWith("image/") || /gif|svg/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 700_000) {
      bitmap.close();
      return file;
    }
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    // keeps transparent PNGs (cut-out products) transparent, everything else becomes JPEG
    const keepAlpha = file.type === "image/png" || file.type === "image/webp";
    if (!keepAlpha) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const type = keepAlpha ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.86));
    if (!blob || blob.size >= file.size) return file;
    const ext = type === "image/png" ? "png" : "jpg";
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + "." + ext, { type });
  } catch {
    return file;
  }
}

/** Shrinks then uploads a photo to the product-images bucket; returns its public URL. */
export async function uploadProductPhoto(original: File): Promise<string> {
  const file = await shrinkImage(original);
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { error } = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type || undefined });
  if (error) throw new Error(error.message);
  return supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

/** WhatsApp link for a Lebanese number typed any way (03 123 456, +961 3 123456, 70123456…). */
export function whatsappLink(phone: string) {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (!d.startsWith("961") && d.length <= 8) d = "961" + d;
  return `https://wa.me/${d}`;
}
