"use client";

import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, Plus, Trash2, ChevronDown, Check, X } from "lucide-react";
import { joinDescription, splitDescription } from "@/lib/productText";
import { Chip, Field, Sheet, Stepper, inputCls } from "./ui";
import { brandFromTitle } from "@/lib/brands";
import { nameFromFile, rowId, supabase, uploadProductPhoto, type Product } from "./shared";

/** Photos of the product: the first one is the main photo. url "" = being uploaded */
type PhotoRow = { uid: string; url: string };
const MAX_PHOTOS = 8;

type ShadeRow = { uid: string; name: string; image_url: string; stock: number };

type FormState = {
  title: string;
  brand: string;
  description: string;
  howTo: string;
  ingredients: string;
  price: string;
  original_price: string;
  rating: string;
  reviews_count: string;
  category: string;
  photos: PhotoRow[];
  stock: number;
  is_new: boolean;
  is_bestseller: boolean;
  variants: ShadeRow[];
};

function emptyForm(category: string): FormState {
  return {
    title: "",
    brand: "",
    description: "",
    howTo: "",
    ingredients: "",
    price: "",
    original_price: "",
    rating: "5",
    reviews_count: "0",
    category,
    photos: [],
    stock: 1,
    is_new: false,
    is_bestseller: false,
    variants: [],
  };
}

function fromProduct(p: Product): FormState {
  return {
    title: p.title,
    brand: p.brand ?? "",
    ...splitDescription(p.description),
    price: String(p.price),
    original_price: p.original_price ? String(p.original_price) : "",
    rating: String(p.rating ?? 5),
    reviews_count: String(p.reviews_count ?? 0),
    category: p.category,
    photos: [...new Set([p.image_url, ...(p.images ?? [])])].filter(Boolean).map((url) => ({ uid: rowId(), url })),
    stock: Number(p.stock) || 0,
    is_new: !!p.is_new,
    is_bestseller: !!p.is_bestseller,
    variants: (p.variants ?? []).map((v) => ({ uid: rowId(), name: v.name, image_url: v.image_url ?? "", stock: Number(v.stock) || 0 })),
  };
}

export type ProductFormProps = {
  categories: string[];
  /** product being edited */
  product?: Product | null;
  /** product being copied into a new one */
  template?: Product | null;
  defaultCategory: string;
  onClose: () => void;
  /** called after each save; `another` = the form stays open for the next product */
  onSaved: (title: string, another: boolean) => void;
  /** remembers the category for the next product */
  onCategory?: (category: string) => void;
};

export function ProductForm({ categories, product, template, defaultCategory, onClose, onSaved, onCategory }: ProductFormProps) {
  const editing = !!product;
  const [initial] = useState<FormState>(() =>
    product ? fromProduct(product) : template ? { ...fromProduct(template), is_bestseller: false } : emptyForm(defaultCategory)
  );
  const [form, setForm] = useState<FormState>(initial);
  const [busy, setBusy] = useState<string[]>([]); // photo or shade uids being uploaded
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));
  const setShade = (uid: string, patch: Partial<ShadeRow>) =>
    setForm((f) => ({ ...f, variants: f.variants.map((v) => (v.uid === uid ? { ...v, ...patch } : v)) }));

  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const uploading = busy.length > 0;
  const hasShades = form.variants.length > 0;
  const priceNum = parseFloat(form.price.replace(",", "."));
  const missing = {
    photo: !form.photos.some((x) => x.url),
    title: !form.title.trim(),
    price: !(priceNum > 0),
    shadeName: form.variants.some((v) => !v.name.trim()),
  };
  const shadesWithoutPhoto = form.variants.filter((v) => v.name.trim() && !v.image_url && !busy.includes(v.uid));
  const catList = categories.includes(form.category) || !form.category ? categories : [form.category, ...categories];

  async function upload(key: string, file: File, apply: (url: string) => void, failed?: () => void) {
    setBusy((b) => [...b, key]);
    setError(null);
    try {
      apply(await uploadProductPhoto(file));
    } catch (err) {
      failed?.();
      setError(err instanceof Error ? `Photo upload failed: ${err.message}` : "Photo upload failed.");
    } finally {
      setBusy((b) => b.filter((k) => k !== key));
    }
  }

  const removePhoto = (uid: string) => setForm((f) => ({ ...f, photos: f.photos.filter((x) => x.uid !== uid) }));
  const makeMain = (uid: string) =>
    setForm((f) => ({ ...f, photos: [...f.photos.filter((x) => x.uid === uid), ...f.photos.filter((x) => x.uid !== uid)] }));

  function pickPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!picked.length) return;
    const files = picked.slice(0, Math.max(0, MAX_PHOTOS - form.photos.length));
    if (!form.title.trim()) {
      const guess = nameFromFile(picked[0].name);
      if (guess) set({ title: guess });
    }
    const rows = files.map(() => ({ uid: rowId(), url: "" }));
    setForm((f) => ({ ...f, photos: [...f.photos, ...rows] }));
    rows.forEach((row, i) =>
      void upload(
        row.uid,
        files[i],
        (url) => setForm((f) => ({ ...f, photos: f.photos.map((x) => (x.uid === row.uid ? { ...x, url } : x)) })),
        () => removePhoto(row.uid),
      ),
    );
    if (files.length < picked.length) setError(`${MAX_PHOTOS} photos maximum per product: the last ones were not added.`);
  }

  function pickShadePhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;
    const rows = files.map((f) => ({ uid: rowId(), name: nameFromFile(f.name), image_url: "", stock: 1 }));
    setForm((f) => ({ ...f, variants: [...f.variants, ...rows] }));
    rows.forEach((row, i) => void upload(row.uid, files[i], (url) => setShade(row.uid, { image_url: url })));
  }

  function pickOneShadePhoto(uid: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void upload(uid, file, (url) => setShade(uid, { image_url: url }));
  }

  function close() {
    if (dirty && !saving && !confirm("Leave without saving? Your changes will be lost.")) return;
    onClose();
  }

  async function save(another: boolean) {
    setTried(true);
    if (uploading) return setError("Wait a second: the photos are still uploading.");
    if (missing.photo) return setError("Add a photo of the product.");
    if (missing.title) return setError("Give the product a name.");
    if (missing.price) return setError("Enter the price.");
    if (missing.shadeName) return setError("Every shade needs a name (or remove the empty one).");

    setSaving(true);
    setError(null);
    const variants = hasShades
      ? form.variants.map((v) => ({ name: v.name.trim(), image_url: v.image_url || null, stock: v.stock }))
      : null;
    const was = parseFloat(form.original_price.replace(",", "."));
    const urls = form.photos.map((x) => x.url).filter(Boolean);
    // Texts not touched: kept exactly as they were written
    const source = product ?? template;
    const before = splitDescription(source?.description);
    const sameText = source && (["description", "howTo", "ingredients"] as const).every((k) => before[k] === form[k]);
    const payload = {
      title: form.title.trim(),
      brand: form.brand.trim() || null,
      description: sameText ? (source.description ?? "") : joinDescription(form),
      price: priceNum,
      original_price: was > priceNum ? was : null,
      rating: Math.min(5, Math.max(0, parseFloat(form.rating) || 5)),
      reviews_count: parseInt(form.reviews_count, 10) || 0,
      category: form.category,
      image_url: urls[0],
      images: urls.slice(1),
      stock: variants ? variants.reduce((s, v) => s + v.stock, 0) : form.stock,
      is_new: form.is_new,
      is_bestseller: form.is_bestseller,
      variants,
    };
    const save = (row: Partial<typeof payload>) =>
      editing ? supabase.from("products").update(row).eq("id", product!.id) : supabase.from("products").insert(row);
    const row: Partial<typeof payload> = { ...payload };
    let { error: err } = await save(row);
    // Database without the "brand" or "images" column yet (supabase/products-brand.sql,
    // products-photos.sql not run): save the rest. Extra photos are never dropped silently.
    for (const column of ["brand", "images"] as const) {
      if (!err || !new RegExp(`\\b${column}\\b`, "i").test(err.message)) continue;
      if (column === "images" && payload.images.length) {
        setSaving(false);
        return setError("Not saved: the shop can't keep several photos yet (the database update is missing). Keep only one photo to save now.");
      }
      delete row[column];
      ({ error: err } = await save(row));
    }
    setSaving(false);
    if (err) return setError(err.message);

    onCategory?.(form.category);
    onSaved(payload.title, another);
    if (another) {
      // ready for the next product: same category, everything else empty
      setForm(emptyForm(form.category));
      setTried(false);
      setDetailsOpen(false);
      scrollRef.current?.scrollIntoView({ block: "start" });
    }
  }

  const bad = (k: keyof typeof missing) => tried && missing[k];

  const footer = (
    <div>
      {error && <p className="text-sm text-destructive mb-2">{error}</p>}
      <div className="flex gap-2">
        {!editing && (
          <button
            type="button"
            onClick={() => save(true)}
            disabled={saving || uploading}
            className="flex-1 h-12 rounded-xl border-2 border-foreground text-foreground font-semibold text-[15px] disabled:opacity-50 active:scale-[0.98]"
          >
            Save &amp; add another
          </button>
        )}
        <button
          type="button"
          onClick={() => save(false)}
          disabled={saving || uploading}
          className="flex-1 h-12 rounded-xl bg-foreground text-background font-semibold text-[15px] flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98]"
        >
          {uploading ? (
            <>
              <Loader2 size={18} className="animate-spin" /> Uploading…
            </>
          ) : saving ? (
            <>
              <Loader2 size={18} className="animate-spin" /> Saving…
            </>
          ) : (
            <>
              <Check size={18} /> {editing ? "Save changes" : "Save"}
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <Sheet title={editing ? "Edit product" : template ? "New product (copy)" : "New product"} onClose={close} footer={footer}>
      <div ref={scrollRef}>
        <div className="p-4 space-y-6 max-w-xl mx-auto">
          {/* 1. Photos */}
          <section>
            <div className={`relative rounded-2xl overflow-hidden bg-card border ${bad("photo") ? "border-destructive" : "border-border"}`}>
              {form.photos[0]?.url ? (
                <div className="aspect-[4/3] bg-white flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.photos[0].url} alt="" className="max-w-full max-h-full object-contain" />
                </div>
              ) : (
                <div className="aspect-[4/3] flex flex-col items-center justify-center gap-1 text-muted-foreground">
                  <ImagePlus size={34} strokeWidth={1.5} />
                  <span className="text-sm">Product photos</span>
                </div>
              )}
              {form.photos[0] && busy.includes(form.photos[0].uid) && (
                <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                  <Loader2 size={30} className="animate-spin text-foreground" />
                </div>
              )}
            </div>

            {form.photos.length > 0 && (
              <>
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {form.photos.map((x, i) => (
                    <div key={x.uid} className="relative">
                      <button
                        type="button"
                        onClick={() => makeMain(x.uid)}
                        disabled={!x.url}
                        aria-label={i ? `Make photo ${i + 1} the main photo` : "Main photo"}
                        className={`block w-full aspect-square rounded-xl overflow-hidden bg-white border-2 ${i === 0 ? "border-foreground" : "border-border"}`}
                      >
                        {x.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={x.url} alt="" className="w-full h-full object-contain" />
                        ) : (
                          <span className="w-full h-full flex items-center justify-center">
                            <Loader2 size={18} className="animate-spin" />
                          </span>
                        )}
                      </button>
                      {i === 0 && <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-foreground text-background text-[10px] font-semibold pointer-events-none">Main</span>}
                      {x.url && (
                        <button
                          type="button"
                          onClick={() => removePhoto(x.uid)}
                          aria-label={`Remove photo ${i + 1}`}
                          className="absolute -top-1.5 -right-1.5 w-8 h-8 rounded-full bg-card border border-border shadow-sm flex items-center justify-center"
                        >
                          <X size={15} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {form.photos.length > 1 && <p className="text-xs text-muted-foreground mt-2">Tap a photo to make it the main one.</p>}
              </>
            )}

            {form.photos.length < MAX_PHOTOS && (
              <div className="grid grid-cols-2 gap-2 mt-2">
                <label className="h-12 rounded-xl bg-secondary flex items-center justify-center gap-2 text-[15px] font-medium cursor-pointer active:scale-[0.98]">
                  <Camera size={19} /> Take photo
                  <input type="file" accept="image/*" capture="environment" onChange={pickPhotos} className="hidden" />
                </label>
                <label className="h-12 rounded-xl bg-secondary flex items-center justify-center gap-2 text-[15px] font-medium cursor-pointer active:scale-[0.98]">
                  <ImagePlus size={19} /> {form.photos.length ? "Add photos" : "From gallery"}
                  <input type="file" accept="image/*" multiple onChange={pickPhotos} className="hidden" />
                </label>
              </div>
            )}
          </section>

          {/* 2. Name + price */}
          <Field label="Name">
            <input
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="e.g. Rhode Peptide Lip Tint"
              autoCapitalize="words"
              enterKeyHint="next"
              className={`${inputCls} ${bad("title") ? "border-destructive" : ""}`}
            />
          </Field>

          <Field label="Brand" hint="For Google. Leave empty if the name starts with the brand">
            <input
              value={form.brand}
              onChange={(e) => set({ brand: e.target.value })}
              placeholder={brandFromTitle(form.title) || "e.g. Rhode"}
              autoCapitalize="words"
              enterKeyHint="next"
              className={inputCls}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Price">
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <input
                  inputMode="decimal"
                  value={form.price}
                  onChange={(e) => set({ price: e.target.value.replace(/[^\d.,]/g, "") })}
                  placeholder="0.00"
                  className={`${inputCls} pl-8 ${bad("price") ? "border-destructive" : ""}`}
                />
              </div>
            </Field>
            <Field label="Old price (promo)" hint="Leave empty if no promo">
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <input
                  inputMode="decimal"
                  value={form.original_price}
                  onChange={(e) => set({ original_price: e.target.value.replace(/[^\d.,]/g, "") })}
                  placeholder="—"
                  className={`${inputCls} pl-8`}
                />
              </div>
            </Field>
          </div>

          {/* 3. Category */}
          <div>
            <span className="block text-[13px] font-semibold text-foreground mb-2">Category</span>
            <div className="flex flex-wrap gap-2">
              {catList.map((c) => (
                <Chip key={c} active={form.category === c} onClick={() => set({ category: c })}>
                  {c}
                </Chip>
              ))}
            </div>
          </div>

          {/* 4. Stock (or shades) */}
          {!hasShades && (
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="block text-[13px] font-semibold text-foreground">Stock</span>
                <span className="text-xs text-muted-foreground">{form.stock === 0 ? "Shows as sold out" : "Pieces available"}</span>
              </div>
              <Stepper value={form.stock} onChange={(v) => set({ stock: v })} label="Stock" />
            </div>
          )}

          <section className="rounded-2xl border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-2 mb-1">
              <div>
                <span className="block text-[15px] font-semibold text-foreground">Shades</span>
                <span className="text-xs text-muted-foreground">
                  {hasShades
                    ? `${form.variants.length} shade${form.variants.length > 1 ? "s" : ""} · ${form.variants.reduce((s, v) => s + v.stock, 0)} in stock`
                    : "Only if the product comes in several colours"}
                </span>
              </div>
            </div>

            {hasShades && (
              <div className="space-y-2 mt-3">
                {form.variants.map((v) => {
                  const up = busy.includes(v.uid);
                  return (
                    <div key={v.uid} className="flex items-center gap-2 rounded-xl bg-secondary/60 p-2">
                      <label
                        className={`relative w-16 h-16 rounded-lg overflow-hidden bg-white shrink-0 cursor-pointer border-2 ${
                          !v.image_url && !up ? "border-dashed border-amber-400" : "border-transparent"
                        }`}
                        aria-label={v.image_url ? "Change this shade's photo" : "Add this shade's photo"}
                      >
                        {v.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={v.image_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="w-full h-full flex flex-col items-center justify-center text-[11px] text-amber-700 font-medium">
                            <Camera size={17} />
                            Photo
                          </span>
                        )}
                        {up && (
                          <span className="absolute inset-0 bg-white/75 flex items-center justify-center">
                            <Loader2 size={18} className="animate-spin" />
                          </span>
                        )}
                        <input type="file" accept="image/*" onChange={(e) => pickOneShadePhoto(v.uid, e)} className="hidden" disabled={up} />
                      </label>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <input
                          value={v.name}
                          onChange={(e) => setShade(v.uid, { name: e.target.value })}
                          placeholder="Shade name"
                          className={`w-full h-10 px-3 bg-card border rounded-lg text-base outline-none focus:border-foreground/40 ${
                            tried && !v.name.trim() ? "border-destructive" : "border-border"
                          }`}
                        />
                        <div className="flex items-center justify-between gap-2">
                          <Stepper size="sm" value={v.stock} onChange={(n) => setShade(v.uid, { stock: n })} label={`Stock of ${v.name || "shade"}`} />
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, variants: f.variants.filter((x) => x.uid !== v.uid) }))}
                            className="w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground active:bg-card"
                            aria-label="Remove this shade"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {shadesWithoutPhoto.length > 0 && (
              <p className="mt-2 text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2">
                No photo yet for <strong>{shadesWithoutPhoto.map((v) => v.name.trim()).join(", ")}</strong>: customers who pick it will see the main photo.
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 mt-3">
              <label className="h-11 rounded-xl bg-secondary flex items-center justify-center gap-1.5 text-sm font-medium cursor-pointer active:scale-[0.98]">
                <ImagePlus size={17} /> Shades from photos
                <input type="file" accept="image/*" multiple onChange={pickShadePhotos} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, variants: [...f.variants, { uid: rowId(), name: "", image_url: "", stock: 1 }] }))}
                className="h-11 rounded-xl bg-secondary flex items-center justify-center gap-1.5 text-sm font-medium active:scale-[0.98]"
              >
                <Plus size={17} /> Add a shade
              </button>
            </div>
            {!hasShades && <p className="text-xs text-muted-foreground mt-2">Tip: pick one photo per colour and each photo becomes a shade.</p>}
          </section>

          {/* 5. Badges */}
          <div>
            <span className="block text-[13px] font-semibold text-foreground mb-2">Badges</span>
            <div className="flex flex-wrap gap-2">
              <Chip active={form.is_new} onClick={() => set({ is_new: !form.is_new })}>
                {form.is_new && <Check size={15} className="inline -mt-0.5 mr-1" />}New
              </Chip>
              <Chip active={form.is_bestseller} onClick={() => set({ is_bestseller: !form.is_bestseller })}>
                {form.is_bestseller && <Check size={15} className="inline -mt-0.5 mr-1" />}Best seller
              </Chip>
            </div>
          </div>

          {/* 6. Optional details */}
          <section className="rounded-2xl border border-border bg-card">
            <button
              type="button"
              onClick={() => setDetailsOpen((o) => !o)}
              className="w-full h-12 px-3 flex items-center justify-between text-[15px] font-semibold"
              aria-expanded={detailsOpen}
            >
              Description, how to use (optional)
              <ChevronDown size={18} className={`transition-transform ${detailsOpen ? "rotate-180" : ""}`} />
            </button>
            {detailsOpen && (
              <div className="px-3 pb-3 space-y-4">
                <Field label="Description">
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) => set({ description: e.target.value })}
                    placeholder="A few words about the product (optional)"
                    className={`${inputCls} h-auto py-3 resize-none`}
                  />
                </Field>
                <Field label="How to use">
                  <textarea
                    rows={4}
                    value={form.howTo}
                    onChange={(e) => set({ howTo: e.target.value })}
                    placeholder={"1. Apply to clean skin.\n2. Blend gently."}
                    className={`${inputCls} h-auto py-3 resize-none`}
                  />
                </Field>
                <Field label="Ingredients">
                  <textarea
                    rows={3}
                    value={form.ingredients}
                    onChange={(e) => set({ ingredients: e.target.value })}
                    placeholder="Copy the list from the box (optional)"
                    className={`${inputCls} h-auto py-3 resize-none`}
                  />
                </Field>
                <p className="text-xs text-muted-foreground">An empty box is not shown on the product page.</p>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Rating (0-5)">
                    <input inputMode="decimal" value={form.rating} onChange={(e) => set({ rating: e.target.value })} className={inputCls} />
                  </Field>
                  <Field label="Number of reviews">
                    <input inputMode="numeric" value={form.reviews_count} onChange={(e) => set({ reviews_count: e.target.value.replace(/\D/g, "") })} className={inputCls} />
                  </Field>
                </div>
              </div>
            )}
          </section>

        </div>
      </div>
    </Sheet>
  );
}
