"use client";

// "My orders": the orders placed from this device (there are no customer
// accounts), kept in localStorage so customers can come back to the tracking
// page. The person icon of the header leads here.
import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronRight, Package } from "lucide-react";
import { useSite } from "./site/SiteProvider";
import { SmartLink } from "./site/SmartLink";
import { T } from "./site/T";

const KEY = "g4l_orders";
const EVENT = "g4l-orders";

export type SavedOrder = { id: string; at: string; total: number; items: number };

function readRaw(): string {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string | null): SavedOrder[] {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((o) => o && typeof o.id === "string") : [];
  } catch {
    return [];
  }
}

export function rememberOrder(order: SavedOrder) {
  try {
    const list = parse(readRaw()).filter((o) => o.id !== order.id);
    localStorage.setItem(KEY, JSON.stringify([order, ...list].slice(0, 20)));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // private mode / storage full: the WhatsApp message still has the tracking link
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function MyOrders() {
  const { price, t } = useSite();
  // null while rendering on the server: the list only exists in the browser
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const orders = useMemo(() => parse(raw), [raw]);

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2" style={{ fontFamily: "var(--font-display-family)" }}>
        <T k="orders.title" />
      </h1>
      <p className="text-sm text-muted-foreground mb-8">
        <T k="orders.subtitle" />
      </p>

      {raw !== null && orders.length === 0 && (
        <div className="bg-secondary rounded-2xl p-8 text-center">
          <Package size={32} className="mx-auto mb-3 text-muted-foreground" strokeWidth={1.5} />
          <p className="font-semibold text-foreground">
            <T k="orders.emptyTitle" />
          </p>
          <p className="text-sm text-muted-foreground mt-1 mb-5">
            <T k="orders.emptyText" />
          </p>
          <Link href="/" className="inline-flex px-6 py-3 bg-primary text-primary-foreground text-sm font-semibold" style={{ borderRadius: "var(--btn-radius, 9999px)" }}>
            <T k="orders.emptyButton" />
          </Link>
        </div>
      )}

      {orders.length > 0 && (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/order/${o.id}`}
                className="flex items-center gap-4 bg-card border border-border rounded-2xl p-4 hover:border-foreground/30 transition-colors"
              >
                <span className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center shrink-0">
                  <Package size={20} strokeWidth={1.5} className="text-foreground" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-foreground">
                    {t("orders.placedOn", {
                      date: new Date(o.at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }),
                    })}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {t("orders.items", { n: o.items })} · {price(o.total)}
                  </span>
                </span>
                <span className="flex items-center gap-0.5 text-sm font-medium text-foreground shrink-0">
                  <T k="orders.track" />
                  <ChevronRight size={16} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="text-sm text-muted-foreground mt-8 text-center">
        <SmartLink link={{ type: "whatsapp" }} className="underline underline-offset-4 hover:text-foreground">
          <T k="orders.help" />
        </SmartLink>
      </p>
    </div>
  );
}
