"use client";

import { useState } from "react";
import { Camera, ImagePlus, Loader2, Trash2, Check } from "lucide-react";
import { Chip, Sheet, Stepper } from "./ui";
import { nameFromFile, rowId, supabase, uploadProductPhoto } from "./shared";

type Row = { uid: string; image_url: string; uploading: boolean; failed: boolean; title: string; price: string; was: string; stock: number; category: string };

/** Several photos at once: each photo becomes a product, only name and price to type. */
export function QuickAdd({
  categories,
  defaultCategory,
  onClose,
  onDone,
  onCategory,
}: {
  categories: string[];
  defaultCategory: string;
  onClose: () => void;
  onDone: (count: number) => void;
  onCategory?: (category: string) => void;
}) {
  const [category, setCategory] = useState(defaultCategory);
  const [rows, setRows] = useState<Row[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [markNew, setMarkNew] = useState(false);

  const setRow = (uid: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
  const priceOf = (r: Row) => parseFloat(r.price.replace(",", "."));
  // old price before the promo: kept only when it is higher than the price
  const wasOf = (r: Row) => {
    const was = parseFloat(r.was.replace(",", "."));
    return was > priceOf(r) ? was : null;
  };
  const incomplete = rows.filter((r) => !r.title.trim() || !(priceOf(r) > 0) || !r.image_url);
  const uploading = rows.some((r) => r.uploading);

  function addPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;
    const fresh: Row[] = files.map((f) => ({
      uid: rowId(),
      image_url: "",
      uploading: true,
      failed: false,
      title: nameFromFile(f.name),
      price: "",
      was: "",
      stock: 1,
      category,
    }));
    setRows((rs) => [...rs, ...fresh]);
    fresh.forEach((row, i) => {
      uploadProductPhoto(files[i])
        .then((url) => setRow(row.uid, { image_url: url, uploading: false }))
        .catch(() => setRow(row.uid, { uploading: false, failed: true }));
    });
  }

  function changeCategoryForAll(c: string) {
    // rows that still had the old shared category follow the new one
    setRows((rs) => rs.map((r) => (r.category === category ? { ...r, category: c } : r)));
    setCategory(c);
  }

  function close() {
    if (rows.length && !saving && !confirm("Leave without creating these products?")) return;
    onClose();
  }

  async function createAll() {
    setTried(true);
    if (uploading) return setError("Wait a second: the photos are still uploading.");
    if (!rows.length) return;
    if (incomplete.length) return setError(`${incomplete.length} product${incomplete.length > 1 ? "s need" : " needs"} a name and a price (in red).`);
    setSaving(true);
    setError(null);
    const payload = rows.map((r) => ({
      title: r.title.trim(),
      description: "",
      price: priceOf(r),
      original_price: wasOf(r),
      rating: 5,
      reviews_count: 0,
      category: r.category,
      image_url: r.image_url,
      stock: r.stock,
      is_new: markNew,
      is_bestseller: false,
      variants: null,
    }));
    const { error: err } = await supabase.from("products").insert(payload);
    setSaving(false);
    if (err) return setError(err.message);
    onCategory?.(category);
    onDone(payload.length);
  }

  const footer = rows.length ? (
    <div>
      {error && <p className="text-sm text-destructive mb-2">{error}</p>}
      <button
        type="button"
        onClick={createAll}
        disabled={saving || uploading}
        className="w-full h-12 rounded-xl bg-foreground text-background font-semibold text-[15px] flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98]"
      >
        {uploading ? (
          <>
            <Loader2 size={18} className="animate-spin" /> Uploading photos…
          </>
        ) : saving ? (
          <>
            <Loader2 size={18} className="animate-spin" /> Creating…
          </>
        ) : (
          <>
            <Check size={18} /> Create {rows.length} product{rows.length > 1 ? "s" : ""}
          </>
        )}
      </button>
    </div>
  ) : undefined;

  const pickers = (
    <div className="grid grid-cols-2 gap-2">
      <label className="h-12 rounded-xl bg-foreground text-background flex items-center justify-center gap-2 text-[15px] font-semibold cursor-pointer active:scale-[0.98]">
        <ImagePlus size={19} /> {rows.length ? "Add photos" : "Choose photos"}
        <input type="file" accept="image/*" multiple onChange={addPhotos} className="hidden" />
      </label>
      <label className="h-12 rounded-xl bg-secondary flex items-center justify-center gap-2 text-[15px] font-medium cursor-pointer active:scale-[0.98]">
        <Camera size={19} /> Take photo
        <input type="file" accept="image/*" capture="environment" onChange={addPhotos} className="hidden" />
      </label>
    </div>
  );

  return (
    <Sheet title="Quick add" onClose={close} footer={footer} wide>
      <div className="p-4 space-y-5 max-w-3xl mx-auto">
        <div>
          <span className="block text-[13px] font-semibold text-foreground mb-2">Category</span>
          <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1 no-scrollbar">
            {categories.map((c) => (
              <Chip key={c} active={category === c} onClick={() => changeCategoryForAll(c)}>
                {c}
              </Chip>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Chip active={markNew} onClick={() => setMarkNew((v) => !v)}>
            {markNew && <Check size={15} className="inline -mt-0.5 mr-1" />}« New » badge
          </Chip>
          <span className="text-xs text-muted-foreground">for new arrivals</span>
        </div>

        {rows.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-border bg-card p-6 text-center space-y-4">
            <ImagePlus size={40} strokeWidth={1.4} className="mx-auto text-muted-foreground" />
            <div>
              <p className="font-semibold text-foreground">Add many products at once</p>
              <p className="text-sm text-muted-foreground mt-1">
                Select several photos from the gallery: <strong>one photo = one product</strong>. Then just type each name and price (and the old price if it&apos;s on promo).
              </p>
            </div>
            {pickers}
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {rows.map((r) => {
                const badTitle = tried && !r.title.trim();
                const badPrice = tried && !(priceOf(r) > 0);
                return (
                  <div key={r.uid} className={`rounded-2xl bg-card border p-3 flex gap-3 ${r.failed ? "border-destructive" : "border-border"}`}>
                    <div className="relative w-24 h-24 rounded-xl bg-white border border-border overflow-hidden shrink-0">
                      {r.image_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.image_url} alt="" className="w-full h-full object-contain" />
                      )}
                      {r.uploading && (
                        <span className="absolute inset-0 flex items-center justify-center bg-white/70">
                          <Loader2 size={22} className="animate-spin" />
                        </span>
                      )}
                      {r.failed && <span className="absolute inset-0 flex items-center justify-center text-xs text-destructive text-center p-1">Upload failed</span>}
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <input
                        value={r.title}
                        onChange={(e) => setRow(r.uid, { title: e.target.value })}
                        placeholder="Name"
                        autoCapitalize="words"
                        className={`w-full h-11 px-3 bg-background border rounded-lg text-base outline-none focus:border-foreground/40 ${badTitle ? "border-destructive" : "border-border"}`}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                          <input
                            inputMode="decimal"
                            value={r.price}
                            onChange={(e) => setRow(r.uid, { price: e.target.value.replace(/[^\d.,]/g, "") })}
                            placeholder="Price"
                            className={`w-full h-11 pl-7 pr-2 bg-background border rounded-lg text-base outline-none focus:border-foreground/40 ${badPrice ? "border-destructive" : "border-border"}`}
                          />
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                          <input
                            inputMode="decimal"
                            value={r.was}
                            onChange={(e) => setRow(r.uid, { was: e.target.value.replace(/[^\d.,]/g, "") })}
                            placeholder="Old price"
                            aria-label="Old price (promo), optional"
                            className={`w-full h-11 pl-7 pr-2 bg-background border border-border rounded-lg text-base outline-none focus:border-foreground/40 ${r.was && wasOf(r) !== null ? "line-through text-muted-foreground" : ""}`}
                          />
                        </div>
                      </div>
                      <select
                        value={r.category}
                        onChange={(e) => setRow(r.uid, { category: e.target.value })}
                        className="w-full h-11 px-2 bg-background border border-border rounded-lg text-[15px] outline-none"
                        aria-label="Category"
                      >
                        {(categories.includes(r.category) ? categories : [r.category, ...categories]).map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center justify-between">
                        <Stepper size="sm" value={r.stock} onChange={(n) => setRow(r.uid, { stock: n })} label="Stock" />
                        <button
                          type="button"
                          onClick={() => setRows((rs) => rs.filter((x) => x.uid !== r.uid))}
                          className="w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground active:bg-secondary"
                          aria-label="Remove"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {pickers}
            <p className="text-xs text-muted-foreground">
              « Old price » is optional: fill it only for a promo, it shows crossed out. To add shades or a description, open the product afterwards.
            </p>
          </>
        )}
      </div>
    </Sheet>
  );
}
