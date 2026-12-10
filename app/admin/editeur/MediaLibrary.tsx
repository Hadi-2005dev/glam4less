"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Film, Link as LinkIcon, Loader2, Music, Sparkles, Trash2, Upload, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { MediaKind } from "./context";
import { BUILTIN_ANIMATIONS } from "./animations";

const BUCKET = "site-media";
const FOLDER = "uploads";

const SITE_IMAGES = [
  // images of the current shop design (banner collage for computer and phone, satin background...)
  "/style/hero-collage.webp",
  "/style/hero-collage-m.webp",
  "/style/hero-satin.jpg",
  "/style/about-collage.webp",
  "/style/cat-lips.jpg",
  "/style/cat-eyes.jpg",
  "/style/cat-face.jpg",
  "/style/cat-perfume.jpg",
  "/style/cat-skincare.jpg",
  "/intro/pink-friday.jpg",
  "/redesign/hero.jpg",
  "/redesign/cat-lips.jpg",
  "/redesign/cat-eyes.jpg",
  "/redesign/cat-face.jpg",
  "/redesign/cat-skincare.jpg",
  "/redesign/cat-perfume.jpg",
  "/redesign/logo.png",
  "/about-hero-3.jpg",
  "/hero-1.jpg",
  "/hero-2.jpg",
  "/hero-3.jpg",
  "/icon.png",
  "/logo-mark.png",
];

type Item = { url: string; name: string; path?: string; kind: "image" | "video" | "lottie" | "audio" };

function kindOf(name: string): Item["kind"] {
  const n = name.toLowerCase();
  if (/\.(mp4|webm|mov|m4v)$/.test(n)) return "video";
  if (/\.(json|lottie)$/.test(n)) return "lottie";
  if (/\.(mp3|m4a|aac|wav|ogg|oga|opus)$/.test(n)) return "audio";
  return "image";
}

/** Makes big photos lighter before upload (max 2400px, WebP). GIFs and small files are sent as they are. */
async function compressImage(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const max = 2400;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 700_000) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.86));
  return blob && blob.size < file.size ? blob : file;
}

function safeName(name: string) {
  const base = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return base || "fichier";
}

export function MediaLibrary({ kind, onPick, onClose }: { kind: MediaKind; onPick: (url: string) => void; onClose: () => void }) {
  const supabase = useRef(createClient()).current;
  const [tab, setTab] = useState<"mine" | "site" | "anim" | "link">(kind === "lottie" ? "anim" : "mine");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const accept =
    kind === "image" ? "image/*" : kind === "video" ? "video/mp4,video/webm,video/quicktime" : kind === "lottie" ? ".json,application/json" : kind === "audio" ? "audio/*,.mp3,.m4a,.aac,.wav,.ogg" : "image/*,video/*,.json";

  const load = useCallback(async () => {
    const { data, error } = await supabase.storage.from(BUCKET).list(FOLDER, { limit: 500, sortBy: { column: "created_at", order: "desc" } });
    if (error) {
      setStorageError(error.message);
      setItems([]);
    } else {
      setStorageError(null);
      setItems(
        (data ?? [])
          .filter((f) => f.name && !f.name.startsWith("."))
          .map((f) => {
            const path = `${FOLDER}/${f.name}`;
            return { name: f.name, path, url: supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl, kind: kindOf(f.name) };
          })
      );
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pick = (u: string) => {
    onPick(u);
    onClose();
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    let last: string | null = null;
    for (const file of Array.from(files)) {
      setUploading(file.name);
      try {
        const body = await compressImage(file);
        const ext = body !== file && body.type === "image/webp" ? "webp" : (file.name.split(".").pop() || "bin").toLowerCase();
        const base = safeName(file.name.replace(/\.[^.]+$/, ""));
        const path = `${FOLDER}/${Date.now()}-${base}.${ext}`;
        const options = { contentType: body.type || (ext === "json" ? "application/json" : undefined), cacheControl: "31536000", upsert: false };
        let { error } = await supabase.storage.from(BUCKET).upload(path, body, options);
        // Older storage setups only accept pictures and videos. A sound file plays the same
        // whatever type it is stored under, so it is stored as a video file in that case.
        if (error && kindOf(path) === "audio" && /mime|type/i.test(error.message)) {
          ({ error } = await supabase.storage.from(BUCKET).upload(path, body, { ...options, contentType: "video/mp4" }));
        }
        if (error) throw error;
        last = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        alert(`L'envoi de « ${file.name} » a échoué : ${msg}`);
      }
    }
    setUploading(null);
    await load();
    // A single file: use it right away.
    if (last && files.length === 1) pick(last);
  };

  const remove = async (item: Item) => {
    if (!item.path) return;
    if (!confirm(`Supprimer « ${item.name} » de vos fichiers ?\nS'il est utilisé sur le site, il n'y apparaîtra plus.`)) return;
    await supabase.storage.from(BUCKET).remove([item.path]);
    load();
  };

  const visible = items.filter((i) => kind === "any" || i.kind === kind);
  const title = kind === "image" ? "Choisir une image" : kind === "video" ? "Choisir une vidéo" : kind === "lottie" ? "Choisir une animation" : kind === "audio" ? "Choisir un son" : "Médiathèque";

  return (
    <div className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center bg-black/40" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full sm:max-w-3xl h-[88dvh] sm:h-[80vh] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 h-14 border-b border-zinc-100 shrink-0">
          <h2 className="font-semibold text-zinc-900">{title}</h2>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-full hover:bg-zinc-100 flex items-center justify-center" aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        <div className="flex gap-1 px-3 pt-3 shrink-0 overflow-x-auto">
          {[
            { key: "mine" as const, label: "Mes fichiers" },
            ...(kind === "image" || kind === "any" ? [{ key: "site" as const, label: "Images du site" }] : []),
            ...(kind === "lottie" ? [{ key: "anim" as const, label: "Animations prêtes" }] : []),
            { key: "link" as const, label: "Lien internet" },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`px-3.5 h-9 rounded-full text-sm font-medium whitespace-nowrap ${tab === t.key ? "bg-rose-600 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {tab === "mine" && (
            <>
              <input ref={fileRef} type="file" accept={accept} multiple className="hidden" onChange={(e) => upload(e.target.files)} />
              <button
                type="button"
                disabled={!!uploading || !!storageError}
                onClick={() => fileRef.current?.click()}
                className="w-full mb-3 h-24 rounded-xl border-2 border-dashed border-rose-200 bg-rose-50/60 hover:bg-rose-50 text-rose-700 flex flex-col items-center justify-center gap-1 disabled:opacity-60"
              >
                {uploading ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    <span className="text-sm">Envoi de {uploading}…</span>
                  </>
                ) : (
                  <>
                    <Upload size={20} />
                    <span className="text-sm font-semibold">Envoyer depuis l&apos;appareil</span>
                    <span className="text-[11px] text-rose-500">
                      {kind === "lottie" ? "Fichier d'animation .json (LottieFiles)" : kind === "audio" ? "MP3, M4A ou WAV, quelques secondes" : kind === "video" ? "MP4 ou WebM, 50 Mo max" : "Photos, GIF animés… (réduites automatiquement)"}
                    </span>
                  </>
                )}
              </button>
              {storageError && (
                <div className="mb-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[13px] text-amber-800">
                  L&apos;espace de stockage n&apos;est pas encore prêt (il faut exécuter le fichier <b>supabase/site-editor.sql</b> dans Supabase).
                  En attendant, utilisez « Images du site » ou un lien internet.
                </div>
              )}
              {loading ? (
                <div className="py-10 flex justify-center text-zinc-400">
                  <Loader2 className="animate-spin" />
                </div>
              ) : visible.length === 0 && !storageError ? (
                <p className="py-8 text-center text-sm text-zinc-400">Aucun fichier pour l&apos;instant.</p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {visible.map((it) => (
                    <div key={it.url} className="relative group rounded-xl overflow-hidden border border-zinc-200 bg-zinc-50 aspect-square">
                      <button type="button" onClick={() => pick(it.url)} className="absolute inset-0 flex items-center justify-center" title={it.name}>
                        {it.kind === "image" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={it.url} alt="" loading="lazy" className="w-full h-full object-cover" />
                        ) : it.kind === "audio" ? (
                          <span className="flex flex-col items-center gap-1 text-zinc-500 text-[11px] px-2 text-center break-all">
                            <Music size={22} />
                            {it.name.replace(/^\d+-/, "")}
                          </span>
                        ) : it.kind === "video" ? (
                          <span className="flex flex-col items-center gap-1 text-zinc-500 text-[11px] px-2 text-center break-all">
                            <Film size={22} />
                            {it.name.replace(/^\d+-/, "")}
                          </span>
                        ) : (
                          <span className="flex flex-col items-center gap-1 text-zinc-500 text-[11px] px-2 text-center break-all">
                            <Sparkles size={22} />
                            {it.name.replace(/^\d+-/, "")}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(it)}
                        className="absolute top-1 right-1 w-7 h-7 rounded-full bg-white/90 text-zinc-500 hover:text-red-600 flex items-center justify-center shadow sm:opacity-0 sm:group-hover:opacity-100"
                        aria-label="Supprimer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === "site" && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {SITE_IMAGES.map((src) => (
                <button key={src} type="button" onClick={() => pick(src)} className="rounded-xl overflow-hidden border border-zinc-200 bg-zinc-50 aspect-square">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" loading="lazy" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {tab === "anim" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BUILTIN_ANIMATIONS.map((a) => (
                <button
                  key={a.src}
                  type="button"
                  onClick={() => pick(a.src)}
                  className="rounded-xl border border-zinc-200 hover:border-rose-300 bg-gradient-to-br from-rose-50 to-white p-4 flex flex-col items-center gap-2"
                >
                  <span className="text-3xl" aria-hidden>
                    {a.emoji}
                  </span>
                  <span className="text-sm font-medium text-zinc-700">{a.label}</span>
                </button>
              ))}
              <p className="col-span-full text-[12px] text-zinc-500 leading-snug mt-2">
                Vous pouvez aussi trouver des milliers d&apos;animations gratuites sur <b>lottiefiles.com</b> : téléchargez le fichier « Lottie JSON » puis
                envoyez-le dans « Mes fichiers », ou copiez son lien dans « Lien internet ».
              </p>
            </div>
          )}

          {tab === "link" && (
            <div className="space-y-3 max-w-lg">
              <p className="text-sm text-zinc-600">
                {kind === "audio"
                  ? "Collez le lien direct d'un fichier son (.mp3, .m4a…)."
                  : kind === "video"
                  ? "Collez le lien d'une vidéo YouTube, Vimeo ou d'un fichier MP4."
                  : kind === "lottie"
                  ? "Collez le lien d'une animation Lottie (.json), par exemple depuis LottieFiles."
                  : "Collez l'adresse d'une image trouvée sur internet."}
              </p>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <LinkIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://…"
                    className="w-full h-10 pl-9 pr-3 rounded-lg border border-zinc-200 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                  />
                </div>
                <button
                  type="button"
                  disabled={!/^https?:\/\//i.test(url.trim())}
                  onClick={() => pick(url.trim())}
                  className="h-10 px-4 rounded-lg bg-rose-600 text-white text-sm font-semibold disabled:opacity-40 flex items-center gap-1.5"
                >
                  <Check size={15} />
                  Utiliser
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
