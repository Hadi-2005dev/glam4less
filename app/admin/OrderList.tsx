"use client";

import { useState } from "react";
import { MapPin, Phone, Trash2, MessageCircle } from "lucide-react";
import { Chip } from "./ui";
import { ORDER_STATUSES, money, whatsappLink, type Order, type Product } from "./shared";

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-zinc-200 text-zinc-600",
};
const STATUS_ACTIVE: Record<string, string> = {
  pending: "bg-amber-500 text-white",
  confirmed: "bg-sky-600 text-white",
  delivered: "bg-emerald-600 text-white",
  cancelled: "bg-zinc-600 text-white",
};

function when(iso: string) {
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (days === 0 && new Date().getDate() === d.getDate()) return `Today ${time}`;
  if (days <= 1) return `Yesterday ${time}`;
  return d.toLocaleDateString([], { day: "numeric", month: "short" }) + ` ${time}`;
}

export function OrderList({
  orders,
  products,
  onStatus,
  onDelete,
}: {
  orders: Order[];
  products: Product[];
  onStatus: (id: string, status: string) => void;
  onDelete: (id: string) => void;
}) {
  const [status, setStatus] = useState("all");
  const count = (s: string) => orders.filter((o) => o.status === s).length;
  const list = status === "all" ? orders : orders.filter((o) => o.status === status);

  return (
    <div>
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] md:top-16 z-20 bg-background/95 backdrop-blur-md -mx-4 px-4 py-2 border-b border-border/60">
        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 no-scrollbar">
          <Chip active={status === "all"} onClick={() => setStatus("all")}>
            All · {orders.length}
          </Chip>
          {ORDER_STATUSES.map((s) => (
            <Chip key={s} active={status === s} onClick={() => setStatus(s)}>
              <span className="capitalize">{s}</span> · {count(s)}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid gap-3 pt-3 lg:grid-cols-2">
        {list.map((o) => (
          <article key={o.id} className="rounded-2xl bg-card border border-border p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-[16px] text-foreground truncate">{o.customer_name}</p>
                <p className="text-[13px] text-muted-foreground">{when(o.created_at)}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-bold text-[17px] text-foreground">{money(o.total)}</p>
                <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full capitalize ${STATUS_STYLE[o.status] ?? STATUS_STYLE.cancelled}`}>{o.status}</span>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {o.items.map((item, i) => {
                const prod = products.find((p) => p.id === item.id);
                const img = (item.variant && prod?.variants?.find((v) => v.name === item.variant)?.image_url) || prod?.image_url;
                return (
                  <div key={`${item.id}-${item.variant ?? i}`} className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg bg-white border border-border overflow-hidden shrink-0">
                      {img && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt="" className="w-full h-full object-contain" />
                      )}
                    </div>
                    <p className="text-[14px] text-foreground leading-snug min-w-0 flex-1">
                      {item.title}
                      {item.variant && <span className="text-muted-foreground"> · {item.variant}</span>}
                    </p>
                    <span className="text-[14px] text-muted-foreground shrink-0">×{item.quantity}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 rounded-xl bg-secondary/60 p-3 space-y-1.5 text-[14px]">
              <p className="flex items-start gap-2 text-foreground">
                <MapPin size={16} className="mt-0.5 shrink-0 text-muted-foreground" />
                <span className="min-w-0">{o.address}</span>
              </p>
              {o.notes && <p className="text-muted-foreground pl-6">“{o.notes}”</p>}
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3">
              <a href={`tel:${o.customer_phone.replace(/\s/g, "")}`} className="h-11 rounded-xl bg-secondary flex items-center justify-center gap-2 text-[14px] font-medium active:scale-[0.98]">
                <Phone size={17} /> {o.customer_phone}
              </a>
              <a href={whatsappLink(o.customer_phone)} target="_blank" rel="noreferrer" className="h-11 rounded-xl bg-[#25D366] text-white flex items-center justify-center gap-2 text-[14px] font-semibold active:scale-[0.98]">
                <MessageCircle size={17} /> WhatsApp
              </a>
            </div>

            <div className="flex items-center gap-1.5 mt-3">
              <div className="flex-1 grid grid-cols-4 gap-1 rounded-xl bg-secondary p-1">
                {ORDER_STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onStatus(o.id, s)}
                    className={`h-9 rounded-lg text-[12px] font-semibold capitalize transition-colors ${o.status === s ? STATUS_ACTIVE[s] : "text-muted-foreground"}`}
                    aria-pressed={o.status === s}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => onDelete(o.id)} className="w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground active:bg-secondary hover:text-destructive" aria-label="Delete order">
                <Trash2 size={17} />
              </button>
            </div>
          </article>
        ))}
      </div>
      {list.length === 0 && <p className="text-center text-muted-foreground py-16">No orders here.</p>}
    </div>
  );
}
